import { badRequest, HttpError, notFound } from "../../common/http-error";
import { categorizeEmail } from "../../common/text";
import { env } from "../../config/env";
import { AppDataSource } from "../../database/data-source";
import { Email } from "../../database/entities";
import { renderEmail } from "../email-templates/email-templates.service";
import { resend } from "../inbound/inbound.service";
import { deliveryFor, isLiveRecipient } from "./recipients";
import { replyAddressFor, senderAddress } from "./reply-address";

/**
 * Outgoing emails through Resend, from EMAIL_FROM (contact@louha.fr). Every email sent is stored
 * in `emails` as outbound, linked to the client and contract, so the inbox, the "answered" flag
 * and the proposal follow-up stay right.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

export const isEmailAddress = (address: string) => EMAIL.test(address);

export interface SendEmailInput {
  /** Id of the stored email, when the caller needs to know it (a retry keeps the same one). */
  id?: string;
  /** Resend sends only once for the same key. */
  idempotencyKey?: string;
  /** Where it really goes, when not to `to` and `cc` (see recipients.ts). */
  delivery?: { to: string[]; cc: string[] };
  to?: string[];
  cc?: string[];
  subject?: string;
  text: string;
  html?: string;
  /** Answer this email: same conversation, sent to its sender by default, marked answered. */
  replyToEmailId?: string;
  clientId?: string;
  contractId?: string;
  category?: Email["category"];
}

interface ParentEmail {
  id: string;
  thread_key: string;
  message_id: string | null;
  direction: string;
  from_address: string;
  to_address: string;
  subject: string | null;
  client_id: string | null;
  contract_id: string | null;
}

export const sendEmail = async (input: SendEmailInput) => {
  if (!resend) throw new HttpError(503, "Email sending is not configured (RESEND_API_KEY)");

  let parent: ParentEmail | undefined;
  if (input.replyToEmailId) {
    if (!UUID.test(input.replyToEmailId)) throw badRequest("Invalid replyToEmailId");
    [parent] = await AppDataSource.query(
      `SELECT id, thread_key, message_id, direction, from_address, to_address, subject, client_id, contract_id
       FROM emails WHERE id = $1`,
      [input.replyToEmailId],
    );
    if (!parent) throw notFound("Email to reply to not found");
  }

  const to = input.to?.length
    ? input.to
    : parent
      ? [
          parent.direction === "inbound"
            ? parent.from_address
            : parent.to_address.split(",")[0].trim(),
        ]
      : [];
  if (!to.length) throw badRequest("Missing recipient: give `to` or `replyToEmailId`");
  const invalid = [...to, ...(input.cc ?? [])].find((address) => !EMAIL.test(address));
  if (invalid) throw badRequest(`Invalid email address: ${invalid}`);

  const parentSubject = parent?.subject ?? "";
  const subject =
    input.subject?.trim() ||
    (parent ? (/^re\s*:/i.test(parentSubject) ? parentSubject : `Re: ${parentSubject}`) : "");
  if (!subject) throw badRequest("Missing subject");
  if (!input.text.trim()) throw badRequest("Missing text");

  // Reply headers, so the client's mail app shows the answer in the same conversation.
  const headers: Record<string, string> = {};
  if (parent?.message_id) {
    headers["In-Reply-To"] = parent.message_id;
    const root = parent.thread_key.startsWith("<") ? parent.thread_key : null;
    headers.References = [root, parent.message_id]
      .filter((v, i, all) => v && all.indexOf(v) === i)
      .join(" ");
  }

  const id = input.id ?? crypto.randomUUID();
  const payload = {
    from: env.EMAIL_FROM,
    to: input.delivery?.to ?? to,
    cc: input.delivery?.cc ?? input.cc,
    replyTo: replyAddressFor(id),
    subject,
    text: input.text,
    html: input.html,
    headers,
  };
  const { data, error } = await resend.emails.send(
    payload,
    input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : undefined,
  );
  if (error || !data) throw new HttpError(502, `Resend refused the email: ${error?.message}`);

  const mailbox = senderAddress();
  const contractId = input.contractId ?? parent?.contract_id ?? null;
  const clientId =
    input.clientId ??
    parent?.client_id ??
    (contractId
      ? ((
          await AppDataSource.query(`SELECT client_id FROM contracts WHERE id = $1`, [contractId])
        )[0]?.client_id ?? null)
      : null);

  await AppDataSource.transaction(async (manager) => {
    await manager.insert(Email, {
      id,
      externalId: data.id,
      threadKey: parent?.thread_key ?? `louha:${id}`,
      mailbox,
      direction: "outbound",
      sentAt: new Date(),
      fromAddress: mailbox,
      toAddress: to.join(", "),
      subject,
      body: input.text,
      attachments: [],
      clientId,
      contractId,
      category:
        input.category ??
        (categorizeEmail("outbound", mailbox, `${subject}\n${input.text}`) as Email["category"]),
      answered: null,
    });
    if (parent) {
      await manager.query(
        `UPDATE emails SET answered = true, updated_at = now() WHERE thread_key = $1 AND direction = 'inbound'`,
        [parent.thread_key],
      );
    }
    await manager.query(
      `INSERT INTO activities (kind, text, data, client_id, contract_id, email_id) VALUES ('email_sent', $1, $2, $3, $4, $5)`,
      [
        `Email envoyé à ${to.join(", ")} : ${subject}`,
        { resendId: data.id, ...(input.delivery && { deliveredTo: input.delivery }) },
        clientId,
        contractId,
        id,
      ],
    );
  });

  const [email] = await AppDataSource.query(`SELECT * FROM emails WHERE id = $1`, [id]);
  return email;
};

/**
 * Sends a renewal proposal to the client and marks it sent. Its own subject and body win,
 * the renewal email template fills what is empty. Variables work in both.
 */
export const sendProposal = async (
  proposalId: string,
  { to, senderName }: { to?: string; senderName: string },
) => {
  if (!UUID.test(proposalId)) throw badRequest("Invalid proposal id");
  const [proposal] = await AppDataSource.query(
    `SELECT p.*, p.annual_price::float AS annual_price, cl.email AS client_email
     FROM proposals p JOIN clients cl ON cl.id = p.client_id
     WHERE p.id = $1`,
    [proposalId],
  );
  if (!proposal) throw notFound("Proposal not found");
  if (proposal.status === "signee" || proposal.status === "refusee") {
    throw badRequest(`Proposal is already ${proposal.status}`);
  }
  const recipient = to ?? proposal.client_email;
  if (!recipient) throw badRequest("The client has no email address: give `to`");

  const { subject, body, missing } = await renderEmail(
    "renewal",
    {
      contract: proposal.contract_id,
      proposal: { tier: proposal.tier, annualPrice: proposal.annual_price },
      senderName,
    },
    { subject: proposal.subject?.trim() || undefined, body: proposal.body?.trim() || undefined },
  );
  if (missing.length > 0) {
    throw badRequest(`No value for "${missing.join(", ")}" on this contract: edit the email`);
  }

  const email = await sendEmail({
    to: [recipient],
    delivery: deliveryFor([recipient], []),
    subject,
    text: body,
    clientId: proposal.client_id,
    contractId: proposal.contract_id,
    category: "proposition_renouvellement",
  });
  // TypeORM returns [rows, count] for an UPDATE.
  const [[updated]] = await AppDataSource.query(
    `UPDATE proposals SET status = 'envoyee', subject = $2, body = $3, sent_at = now(), updated_at = now()
     WHERE id = $1 RETURNING *`,
    [proposalId, subject, body],
  );
  /** redirected: it went to our test mailbox instead of the client (see recipients.ts). */
  return { proposal: updated, email, redirected: !isLiveRecipient(recipient) };
};
