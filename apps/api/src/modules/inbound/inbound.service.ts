import { Resend } from "resend";
import { categorizeEmail, htmlToText } from "../../common/text";
import { env } from "../../config/env";
import { AppDataSource } from "../../database/data-source";
import { Email } from "../../database/entities";
import { emailIdFromRecipients, isFromOwnDomain, withoutToken } from "../outbound/reply-address";
import { linkEmail } from "./email-linker";

/**
 * Inbound emails received by Resend are stored in the `emails` table, linked to the client and
 * triaged like the legacy ones, so they show up in /brain/inbox and in the MCP tools.
 * Two ways in, both idempotent (unique external_id): the email.received webhook (instant)
 * and a background sync that lists recent received emails (catches missed webhooks).
 */

export const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

const status = {
  lastSyncAt: null as string | null,
  lastSyncError: null as string | null,
  ingestedSinceStart: 0,
};

const header = (headers: Record<string, string> | null, name: string) => {
  if (!headers) return undefined;
  const key = Object.keys(headers).find((k) => k.toLowerCase() === name);
  return key ? headers[key] : undefined;
};

/** Conversation id: the first Message-ID of the thread. */
const threadKeyOf = (
  headers: Record<string, string> | null,
  messageId: string,
  fallback: string,
) => {
  const root =
    header(headers, "references")?.trim().split(/\s+/)[0] ?? header(headers, "in-reply-to")?.trim();
  return (root || messageId || fallback).slice(0, 255);
};

const exists = async (externalId: string) =>
  (await AppDataSource.query(`SELECT 1 FROM emails WHERE external_id = $1`, [externalId])).length >
  0;

/** Fetches a received email from Resend and stores it. Returns false if it was already stored. */
export const ingestReceivedEmail = async (id: string): Promise<boolean> => {
  if (!resend) throw new Error("RESEND_API_KEY is not set");
  if (await exists(id)) return false;

  const { data: email, error } = await resend.emails.receiving.get(id);
  if (error || !email)
    throw new Error(`Resend: cannot get received email ${id}: ${error?.message}`);

  if (isFromOwnDomain(email.from)) return false;

  const body = email.text?.trim() || (email.html ? htmlToText(email.html) : null);
  const recipients = [...(email.received_for ?? []), ...email.to];
  const mailbox = withoutToken(recipients[0] ?? "inconnu");

  // A reply to one of our emails comes back to contact+<token>@…: same conversation, client, contract.
  const answeredId = emailIdFromRecipients(recipients);
  const [answered] = answeredId
    ? await AppDataSource.query(
        `SELECT thread_key, client_id, contract_id FROM emails WHERE id = $1`,
        [answeredId],
      )
    : [];

  const threadKey = answered?.thread_key ?? threadKeyOf(email.headers, email.message_id, email.id);
  const found = await linkEmail({
    externalAddress: email.from.toLowerCase(),
    subject: email.subject,
    body,
    threadKey,
  });
  const links = {
    clientId: (answered?.client_id as string | null) ?? found.clientId,
    contractId: (answered?.contract_id as string | null) ?? found.contractId,
  };

  const result = await AppDataSource.createQueryBuilder()
    .insert()
    .into(Email)
    .values({
      externalId: email.id,
      messageId: email.message_id || null,
      threadKey,
      mailbox,
      direction: "inbound",
      sentAt: new Date(email.created_at),
      fromAddress: email.from,
      toAddress: email.to.join(", "),
      subject: email.subject || null,
      body,
      attachments: email.attachments.map((a) => a.filename ?? a.id),
      clientId: links.clientId,
      contractId: links.contractId,
      category: categorizeEmail(
        "inbound",
        mailbox,
        `${email.subject ?? ""}\n${body ?? ""}`,
      ) as Email["category"],
      answered: false,
    })
    .orIgnore() // a webhook and the sync can race on the same email
    .execute();

  const created = (result.raw as unknown[]).length > 0;
  if (created) {
    status.ingestedSinceStart += 1;
    console.log(
      `[inbound] stored email ${email.id} from ${email.from} (client: ${links.clientId ?? "unknown"})`,
    );
  }
  return created;
};

/** Lists the most recent received emails and stores the missing ones. */
export const syncReceivedEmails = async (maxPages = 5) => {
  if (!resend) return { stored: 0 };
  let stored = 0;
  let after: string | undefined;

  for (let page = 0; page < maxPages; page++) {
    const { data, error } = await resend.emails.receiving.list(
      after ? { limit: 100, after } : { limit: 100 },
    );
    if (error || !data) throw new Error(`Resend: cannot list received emails: ${error?.message}`);

    let newOnPage = 0;
    for (const email of data.data) {
      if (isFromOwnDomain(email.from) || (await exists(email.id))) continue;
      newOnPage += 1;
      if (await ingestReceivedEmail(email.id)) stored += 1;
    }
    // Newest first: a page with nothing new means we are caught up.
    if (newOnPage === 0 || !data.has_more || data.data.length === 0) break;
    after = data.data[data.data.length - 1].id;
  }
  return { stored };
};

let timer: ReturnType<typeof setInterval> | null = null;
let running = false;

const runSync = async () => {
  if (running) return;
  running = true;
  try {
    const { stored } = await syncReceivedEmails();
    status.lastSyncAt = new Date().toISOString();
    status.lastSyncError = null;
    if (stored > 0) console.log(`[inbound] sync stored ${stored} new email(s)`);
  } catch (error) {
    status.lastSyncError = error instanceof Error ? error.message : String(error);
    console.error(`[inbound] sync failed: ${status.lastSyncError}`);
  } finally {
    running = false;
  }
};

export const startInboundSync = () => {
  if (!resend || env.RESEND_SYNC_INTERVAL_SECONDS <= 0) return;
  void runSync();
  timer = setInterval(runSync, env.RESEND_SYNC_INTERVAL_SECONDS * 1000);
  console.log(`[inbound] syncing received emails every ${env.RESEND_SYNC_INTERVAL_SECONDS}s`);
};

export const stopInboundSync = () => {
  if (timer) clearInterval(timer);
  timer = null;
};

export const inboundStatus = async () => {
  const [counts] = await AppDataSource.query(
    `SELECT COUNT(*)::int AS "received", MAX(sent_at) AS "lastReceivedAt",
       COUNT(*) FILTER (WHERE client_id IS NULL)::int AS "withoutClient"
     FROM emails WHERE external_id IS NOT NULL`,
  );
  return {
    configured: Boolean(resend),
    webhook: Boolean(env.RESEND_WEBHOOK_SECRET),
    syncIntervalSeconds: resend ? env.RESEND_SYNC_INTERVAL_SECONDS : 0,
    ...status,
    ...counts,
  };
};
