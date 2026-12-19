import { env } from "../../config/env";
import { senderAddress } from "./reply-address";

/**
 * The app is open to anyone and its client data is synthetic, with addresses that may belong to
 * real people. Proposals and emails written in the chat therefore only reach EMAIL_LIVE_RECIPIENTS and our own
 * domain; any other recipient is replaced by a mailbox of ours. "*" lifts this.
 */
const TEST_MAILBOX = "demo";

const domainOf = (address: string) => address.slice(address.lastIndexOf("@") + 1);

/** null = every recipient is real. */
export const testMailbox = (allowed: readonly string[] = env.EMAIL_LIVE_RECIPIENTS) =>
  allowed.includes("*") ? null : `${TEST_MAILBOX}@${domainOf(senderAddress())}`;

export const isLiveRecipient = (
  address: string,
  allowed: readonly string[] = env.EMAIL_LIVE_RECIPIENTS,
) => {
  const email = address.trim().toLowerCase();
  const domain = domainOf(email);
  return (
    allowed.includes("*") ||
    domain === domainOf(senderAddress()) ||
    allowed.includes(email) ||
    allowed.includes(`@${domain}`)
  );
};

/** Where an email really goes: each recipient once, never in both To and Cc. */
export const deliveryFor = (
  to: string[],
  cc: string[],
  allowed: readonly string[] = env.EMAIL_LIVE_RECIPIENTS,
) => {
  const mailbox = testMailbox(allowed);
  const real = (address: string) =>
    mailbox && !isLiveRecipient(address, allowed) ? mailbox : address;
  const deliverTo = [...new Set(to.map(real))];
  return {
    to: deliverTo,
    cc: [...new Set(cc.map(real))].filter((address) => !deliverTo.includes(address)),
  };
};
