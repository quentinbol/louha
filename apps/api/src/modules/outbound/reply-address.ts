import { env } from "../../config/env";

/**
 * Resend sets its own Message-ID on outgoing mail, so replies cannot be threaded by headers alone.
 * Each outgoing email instead gets Reply-To: contact+<token>@louha.fr. The domain receives every
 * address through Resend, so the client's reply comes back with the token, which is the id of the
 * email it answers.
 */

/** "Louha <contact@louha.fr>" -> "contact@louha.fr" */
export const senderAddress = (from = env.EMAIL_FROM) =>
  (from.match(/<([^>]+)>/)?.[1] ?? from).trim().toLowerCase();

export const replyAddressFor = (emailId: string) => {
  const [local, domain] = senderAddress().split("@");
  return `${local}+${emailId.replace(/-/g, "")}@${domain}`;
};

/** Finds the token in the recipients of a received email; returns the email id it points to. */
export const emailIdFromRecipients = (recipients: string[]) => {
  const domain = senderAddress().split("@")[1];
  for (const address of recipients) {
    const match = address.toLowerCase().match(/\+([0-9a-f]{32})@(.+)$/);
    if (match && match[2] === domain) {
      const hex = match[1];
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }
  }
  return null;
};

/** "contact+abc@louha.fr" -> "contact@louha.fr" (the mailbox, without the token). */
export const withoutToken = (address: string) => address.toLowerCase().replace(/\+[^@]*@/, "@");

/** Mail sent from our own domain (tests, loops) is not customer mail. */
export const isFromOwnDomain = (from: string) =>
  senderAddress(from).endsWith(`@${senderAddress().split("@")[1]}`);
