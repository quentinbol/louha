/** Text helpers shared by the legacy import and live email ingestion. */

/** Lowercase, no accents, single spaces. */
export const normalize = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/** Rule-based triage of an email (subject + body). */
export const categorizeEmail = (
  direction: string,
  mailbox: string,
  text: string,
): string | null => {
  const t = normalize(text);
  if (direction === "outbound") {
    return mailbox.startsWith("contrats@") && t.includes("renouvellement")
      ? "proposition_renouvellement"
      : null;
  }
  if (t.includes("plus sous contrat") || /^contrat \?/.test(t)) return "plus_sous_contrat";
  if (mailbox.startsWith("compta@") || /facture .*erreur|avoir/.test(t))
    return "contestation_facture";
  if (t.includes("contrat de maintenance")) return "demande_contrat";
  if (/relance|toujours personne|\?\? technicien/.test(t)) return "relance";
  if (t.includes("devis")) return "devis";
  if (/panne|depannage|intervention|urgent|ne (refroidit|marche|fonctionne)/.test(t))
    return "panne";
  return "autre";
};

/** Letters and digits only: "Maison Vasseur II 18" -> "maisonvasseurii18" */
export const slugify = (value: string): string => normalize(value).replace(/[^a-z0-9]/g, "");

/** Plain text of an HTML body (emails, Teams messages). */
export const htmlToText = (html: string) =>
  html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>|<\/(p|div|li|tr|h\d)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
