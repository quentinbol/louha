import { createHash } from "node:crypto";
import { badRequest, HttpError } from "../../common/http-error";
import { parisNow } from "../../common/paris-time";
import { env } from "../../config/env";
import { AppDataSource } from "../../database/data-source";
import type { OutgoingEmailStatus } from "../../database/entities/outgoing-email.entity";
import { isEmailAddress, sendEmail } from "./outbound.service";
import { deliveryFor, isLiveRecipient } from "./recipients";

/**
 * Emails drafted in the chat. A person always decides: "envoyer" and "programmer" come from a
 * click on the draft, never from the assistant. Scheduled ones are sent by the loop below.
 */

const QUEUE_INTERVAL_MS = 20_000;
/** "envoi" for longer than this: the process stopped in the middle, try again. */
const STUCK_MINUTES = 5;
/** Resend forgets an idempotency key after 24 h: past this, a retry could send twice. */
const SAFE_RETRY_HOURS = 23;
const MAX_DAYS_AHEAD = 365;

export interface OutgoingEmailInput {
  messageId: string;
  position: number;
  to: string[];
  cc: string[];
  subject: string;
  body: string;
  /** Contract reference (CT-…) and id of the email answered, as the assistant gave them. */
  contract?: string;
  replyToEmailId?: string;
  action: "enregistrer" | "envoyer" | "programmer";
  /** "programmer" only: Paris time, "2026-12-21T09:00". */
  sendAt?: string;
}

interface OutgoingRow {
  id: string;
  messageId: string;
  position: number;
  status: OutgoingEmailStatus;
  to: string[];
  cc: string[];
  subject: string;
  body: string;
  sendAt: string | null;
  sentAt: string | null;
  error: string | null;
}

const parisText = (column: string) =>
  `to_char(${column} AT TIME ZONE 'Europe/Paris', 'YYYY-MM-DD"T"HH24:MI')`;

const COLUMNS = `id, message_id AS "messageId", position, status, to_addresses AS "to", cc_addresses AS cc,
  subject, body, ${parisText("send_at")} AS "sendAt", ${parisText("sent_at")} AS "sentAt", error`;

const toPublic = (row: OutgoingRow) => ({
  ...row,
  /** Some recipients are replaced by our test mailbox (see recipients.ts). */
  redirected: [...row.to, ...row.cc].some((address) => !isLiveRecipient(address)),
});

export const listOutgoingEmails = async (conversationId: string) => {
  const rows: OutgoingRow[] = await AppDataSource.query(
    `SELECT ${COLUMNS} FROM outgoing_emails WHERE conversation_id = $1 ORDER BY created_at`,
    [conversationId],
  );
  return rows.map(toPublic);
};

/** Paris wall times compare as text. */
export const checkSendAt = (sendAt: string | undefined, now = new Date()) => {
  if (!sendAt || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(sendAt))
    throw badRequest("Invalid sendAt");
  const time = Date.parse(`${sendAt}:00Z`);
  // A day that does not exist (30 February) comes back as another one.
  if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 16) !== sendAt)
    throw badRequest("Invalid sendAt");
  const paris = parisNow(now);
  if (sendAt <= `${paris.date}T${paris.time}`) throw badRequest("sendAt is in the past");
  if (time - now.getTime() > MAX_DAYS_AHEAD * 86_400_000) throw badRequest("sendAt is too far");
  return sendAt;
};

const checkReadyToSend = ({ to, cc, subject, body }: OutgoingEmailInput) => {
  if (!to.length) throw badRequest("Missing recipient");
  const invalid = [...to, ...cc].find((address) => !isEmailAddress(address));
  if (invalid) throw badRequest(`Invalid email address: ${invalid}`);
  if (!subject.trim()) throw badRequest("Missing subject");
  if (!body.trim()) throw badRequest("Missing text");
};

const NEXT_STATUS = {
  enregistrer: "brouillon",
  envoyer: "envoi",
  programmer: "programme",
} as const;

/**
 * Saves the draft as edited, then sends or schedules it. The status check is part of the write:
 * two clicks, or two tabs, cannot send it twice.
 */
export const saveOutgoingEmail = async (conversationId: string, input: OutgoingEmailInput) => {
  if (input.action !== "enregistrer") checkReadyToSend(input);
  const sendAt = input.action === "programmer" ? checkSendAt(input.sendAt) : null;
  if (sendAt && !env.JOBS_ENABLED) throw new HttpError(503, "Scheduled sending is off");

  const [link] = await AppDataSource.query(
    `SELECT
       EXISTS (SELECT 1 FROM ai_messages WHERE id = $1 AND conversation_id = $2 AND role = 'assistant') AS known,
       (SELECT id FROM emails WHERE id::text = $3) AS reply_to,
       (SELECT id FROM contracts WHERE reference = $4) AS contract_id,
       COALESCE((SELECT client_id FROM contracts WHERE reference = $4),
                (SELECT client_id FROM emails WHERE id::text = $3)) AS client_id`,
    [input.messageId, conversationId, input.replyToEmailId ?? null, input.contract ?? null],
  );
  if (!link.known) throw badRequest("This draft is not in this conversation");
  if (input.replyToEmailId && !link.reply_to) throw badRequest("Email to reply to not found");

  const [row]: OutgoingRow[] = await AppDataSource.query(
    `INSERT INTO outgoing_emails (conversation_id, message_id, position, status, to_addresses, cc_addresses,
       subject, body, contract_id, client_id, reply_to_email_id, send_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::timestamp AT TIME ZONE 'Europe/Paris')
     ON CONFLICT (message_id, position) DO UPDATE SET status = EXCLUDED.status,
       to_addresses = EXCLUDED.to_addresses, cc_addresses = EXCLUDED.cc_addresses,
       subject = EXCLUDED.subject, body = EXCLUDED.body, send_at = EXCLUDED.send_at,
       error = NULL, updated_at = now()
     WHERE outgoing_emails.status IN ('brouillon', 'echec')
     RETURNING ${COLUMNS}`,
    [
      conversationId,
      input.messageId,
      input.position,
      NEXT_STATUS[input.action],
      input.to,
      input.cc,
      input.subject.trim(),
      input.body,
      link.contract_id,
      link.client_id,
      link.reply_to,
      sendAt,
    ],
  );
  if (!row) throw new HttpError(409, "This email is already sent or scheduled");
  return toPublic(input.action === "envoyer" ? await deliver(row.id) : row);
};

/** Back to a draft, to edit it or not send it at all. */
export const unscheduleOutgoingEmail = async (conversationId: string, id: string) => {
  // TypeORM returns [rows, count] for an UPDATE.
  const [[row]] = (await AppDataSource.query(
    `UPDATE outgoing_emails SET status = 'brouillon', send_at = NULL, updated_at = now()
     WHERE id = $1 AND conversation_id = $2 AND status = 'programme' RETURNING ${COLUMNS}`,
    [id, conversationId],
  )) as [OutgoingRow[], number];
  if (!row) throw new HttpError(409, "This email is no longer scheduled");
  return toPublic(row);
};

/** Sends a row already marked "envoi", and records how it ended. */
const deliver = async (id: string): Promise<OutgoingRow> => {
  const [row] = await AppDataSource.query(`SELECT * FROM outgoing_emails WHERE id = $1`, [id]);
  const content = [row.to_addresses, row.cc_addresses, row.subject, row.body];
  const fingerprint = createHash("sha256").update(JSON.stringify(content)).digest("hex");
  let error: string | null = null;
  try {
    await sendEmail({
      id,
      idempotencyKey: `${id}/${fingerprint.slice(0, 16)}`,
      to: row.to_addresses,
      cc: row.cc_addresses,
      delivery: deliveryFor(row.to_addresses, row.cc_addresses),
      subject: row.subject,
      text: row.body,
      replyToEmailId: row.reply_to_email_id ?? undefined,
      clientId: row.client_id ?? undefined,
      contractId: row.contract_id ?? undefined,
    });
  } catch (failure) {
    error = failure instanceof Error ? failure.message : String(failure);
    console.error(`[outgoing] email ${id} failed: ${error}`);
  }
  const [[updated]] = (await AppDataSource.query(
    `UPDATE outgoing_emails SET status = $2, error = $3, sent_at = $4, updated_at = now()
     WHERE id = $1 RETURNING ${COLUMNS}`,
    [id, error ? "echec" : "envoye", error, error ? null : new Date()],
  )) as [OutgoingRow[], number];
  return updated;
};

/** Takes what is due, one email at a time, so two API processes never take the same one. */
const claimNext = async (): Promise<string | undefined> => {
  const [[row]] = (await AppDataSource.query(
    `UPDATE outgoing_emails SET status = 'envoi', updated_at = now()
     WHERE id = (
       SELECT id FROM outgoing_emails
       WHERE (status = 'programme' AND send_at <= now())
          OR (status = 'envoi' AND updated_at < now() - make_interval(mins => $1))
       ORDER BY send_at NULLS FIRST LIMIT 1 FOR UPDATE SKIP LOCKED)
     RETURNING id`,
    [STUCK_MINUTES],
  )) as [{ id: string }[], number];
  return row?.id;
};

export const sendDueEmails = async () => {
  await AppDataSource.query(
    `UPDATE outgoing_emails SET status = 'echec', error = 'Interrupted: check the mailbox before retrying'
     WHERE status = 'envoi' AND updated_at < now() - make_interval(hours => $1)`,
    [SAFE_RETRY_HOURS],
  );
  let sent = 0;
  for (let id = await claimNext(); id; id = await claimNext()) {
    await deliver(id);
    sent += 1;
  }
  return sent;
};

let timer: ReturnType<typeof setInterval> | null = null;
let running = false;

const tick = async () => {
  if (running) return;
  running = true;
  try {
    await sendDueEmails();
  } catch (error) {
    console.error("[outgoing] queue failed:", error);
  } finally {
    running = false;
  }
};

export const startOutgoingQueue = () => {
  if (!env.JOBS_ENABLED || timer) return;
  timer = setInterval(() => void tick(), QUEUE_INTERVAL_MS);
  void tick();
};

export const stopOutgoingQueue = () => {
  if (timer) clearInterval(timer);
  timer = null;
};
