import { htmlToText, normalize } from "../../common/text";
import { env } from "../../config/env";
import { AppDataSource } from "../../database/data-source";
import { TeamsMessage } from "../../database/entities";
import { GraphError, graphConfigured, graphGet, graphPages } from "./graph.client";

/**
 * Microsoft Teams channel messages -> `teams_messages`, next to the legacy export.
 * Polling (no public webhook or subscription to renew): each channel is listed newest thread
 * first, and only threads changed since the last sync are read, with their replies.
 * Idempotent and edit-aware: rows are upserted on the Teams message id.
 *
 * Graph application permissions (admin consent): Team.ReadBasic.All, Channel.ReadBasic.All,
 * ChannelMessage.Read.All. Optional: User.Read.All, to match authors to employees by email.
 */

interface GraphMessage {
  id: string;
  replyToId: string | null;
  messageType: string;
  createdDateTime: string;
  lastModifiedDateTime: string | null;
  lastEditedDateTime: string | null;
  deletedDateTime: string | null;
  subject: string | null;
  from: {
    user?: { id: string; displayName: string | null } | null;
    application?: { displayName: string | null } | null;
  } | null;
  body: { contentType: "html" | "text"; content: string };
}

interface Channel {
  teamId: string;
  teamName: string;
  channelId: string;
  name: string;
}

const status = {
  configured: graphConfigured,
  channels: [] as string[],
  lastSyncAt: null as string | null,
  lastSyncError: null as string | null,
  storedSinceStart: 0,
};

/** Per channel: lastModifiedDateTime of the newest thread already synced. In memory: after a
 *  restart the first sync looks back TEAMS_SYNC_LOOKBACK_DAYS again (upserts make it harmless). */
const watermarks = new Map<string, string>();

const channelLabel = (name: string) =>
  `#${normalize(name)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}`;

const listChannels = async (): Promise<Channel[]> => {
  const teams = env.TEAMS_TEAM_IDS.length
    ? await Promise.all(
        env.TEAMS_TEAM_IDS.map((id) =>
          graphGet<{ id: string; displayName: string }>(`/teams/${id}?$select=id,displayName`),
        ),
      )
    : await graphPages<{ id: string; displayName: string }>("/teams?$select=id,displayName");

  const channels: Channel[] = [];
  for (const team of teams) {
    const list = await graphPages<{ id: string; displayName: string }>(
      `/teams/${team.id}/channels?$select=id,displayName`,
    );
    for (const channel of list) {
      channels.push({
        teamId: team.id,
        teamName: team.displayName,
        channelId: channel.id,
        name: channel.displayName,
      });
    }
  }
  return channels;
};

// Authors ---------------------------------------------------------------------------------------

const authorCache = new Map<string, string | null>();
let employeesByName: Map<string, string> | null = null;
let canReadUsers = true;

const employeeFor = async (user: { id: string; displayName: string | null }) => {
  if (authorCache.has(user.id)) return authorCache.get(user.id) ?? null;

  if (!employeesByName) {
    const rows: { id: string; name: string }[] = await AppDataSource.query(
      `SELECT id, first_name || ' ' || last_name AS name FROM employees`,
    );
    employeesByName = new Map(rows.map((row) => [normalize(row.name), row.id]));
  }
  let employeeId = user.displayName
    ? (employeesByName.get(normalize(user.displayName)) ?? null)
    : null;

  if (!employeeId && canReadUsers) {
    try {
      const profile = await graphGet<{ mail: string | null; userPrincipalName: string | null }>(
        `/users/${user.id}?$select=mail,userPrincipalName`,
      );
      const emails = [profile.mail, profile.userPrincipalName]
        .filter(Boolean)
        .map((e) => (e as string).toLowerCase());
      if (emails.length) {
        const rows = await AppDataSource.query(
          `SELECT id FROM employees WHERE lower(email) = ANY($1)`,
          [emails],
        );
        employeeId = rows.length === 1 ? rows[0].id : null;
      }
    } catch (error) {
      if (error instanceof GraphError && error.status === 403)
        canReadUsers = false; // no User.Read.All
      else throw error;
    }
  }
  authorCache.set(user.id, employeeId);
  return employeeId;
};

// Storage ---------------------------------------------------------------------------------------

const save = async (channel: Channel, message: GraphMessage, replyToId: string | null) => {
  if (message.messageType !== "message" || message.deletedDateTime) return null;

  const text = (
    message.body.contentType === "html" ? htmlToText(message.body.content) : message.body.content
  ).trim();
  const subject = message.subject?.trim();
  const user = message.from?.user ?? null;

  const [row] = await AppDataSource.createQueryBuilder()
    .insert()
    .into(TeamsMessage)
    .values({
      externalId: message.id,
      channel: channelLabel(channel.name),
      sentAt: new Date(message.createdDateTime),
      editedAt: message.lastEditedDateTime ? new Date(message.lastEditedDateTime) : null,
      authorId: user ? await employeeFor(user) : null,
      authorName: user?.displayName ?? message.from?.application?.displayName ?? null,
      text: subject && !text.startsWith(subject) ? `${subject}\n${text}` : text || "(pièce jointe)",
      replyToId,
    })
    .orUpdate(["text", "edited_at", "author_id", "author_name", "reply_to_id"], ["external_id"])
    .returning(["id"])
    .execute()
    .then((result) => result.raw as { id: string }[]);
  return row.id;
};

const syncChannel = async (channel: Channel) => {
  const key = `${channel.teamId}/${channel.channelId}`;
  const since =
    watermarks.get(key) ??
    new Date(Date.now() - env.TEAMS_SYNC_LOOKBACK_DAYS * 86_400_000).toISOString();
  const base = `/teams/${channel.teamId}/channels/${channel.channelId}/messages`;

  // Threads come sorted by the last change in the thread (root or reply), newest first.
  const threads = await graphPages<GraphMessage>(
    `${base}?$top=50`,
    (m) => (m.lastModifiedDateTime ?? m.createdDateTime) <= since,
  );

  let stored = 0;
  for (const root of threads) {
    const rootId = await save(channel, root, null);
    if (rootId) stored += 1;
    const replies = await graphPages<GraphMessage>(`${base}/${root.id}/replies?$top=50`);
    for (const reply of replies) {
      if ((reply.lastModifiedDateTime ?? reply.createdDateTime) <= since) continue;
      if (await save(channel, reply, rootId)) stored += 1;
    }
  }
  if (threads[0])
    watermarks.set(key, threads[0].lastModifiedDateTime ?? threads[0].createdDateTime);
  return stored;
};

export const syncTeams = async () => {
  if (!graphConfigured) return { stored: 0 };
  const channels = await listChannels();
  status.channels = channels.map((c) => `${c.teamName} ${channelLabel(c.name)}`);

  let stored = 0;
  for (const channel of channels) stored += await syncChannel(channel);
  status.storedSinceStart += stored;
  return { stored };
};

let timer: ReturnType<typeof setInterval> | null = null;
let running = false;

const runSync = async () => {
  if (running) return;
  running = true;
  try {
    const { stored } = await syncTeams();
    status.lastSyncAt = new Date().toISOString();
    status.lastSyncError = null;
    if (stored > 0) console.log(`[teams] stored or updated ${stored} message(s)`);
  } catch (error) {
    status.lastSyncError = error instanceof Error ? error.message : String(error);
    console.error(`[teams] sync failed: ${status.lastSyncError}`);
  } finally {
    running = false;
  }
};

export const startTeamsSync = () => {
  if (!graphConfigured || env.TEAMS_SYNC_INTERVAL_SECONDS <= 0) return;
  void runSync();
  timer = setInterval(runSync, env.TEAMS_SYNC_INTERVAL_SECONDS * 1000);
  console.log(`[teams] syncing channel messages every ${env.TEAMS_SYNC_INTERVAL_SECONDS}s`);
};

export const stopTeamsSync = () => {
  if (timer) clearInterval(timer);
  timer = null;
};

export const teamsStatus = async () => {
  const [counts] = await AppDataSource.query(
    `SELECT COUNT(*)::int AS "received", MAX(sent_at) AS "lastMessageAt"
     FROM teams_messages WHERE external_id IS NOT NULL`,
  );
  return {
    ...status,
    /** "graph" = real Microsoft Teams; "simulation" = POST /inbound/teams/mock. */
    mode: graphConfigured ? "graph" : "simulation",
    syncIntervalSeconds: graphConfigured ? env.TEAMS_SYNC_INTERVAL_SECONDS : 0,
    ...counts,
  };
};
