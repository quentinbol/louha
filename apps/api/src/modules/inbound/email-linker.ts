import { normalize, slugify } from "../../common/text";
import { AppDataSource } from "../../database/data-source";

/**
 * Finds the client (and contract) an email is about, with the same rules as the legacy import,
 * most reliable first: contract number, client email, invoice number, client name in the
 * subject, client name in the sender's domain, then the rest of the conversation.
 */

const CACHE_TTL_MS = 10 * 60 * 1000;

interface ClientKey {
  id: string;
  name: string;
  slug: string;
}

let cache: { loadedAt: number; clients: ClientKey[]; byName: Map<string, string | null> } | null =
  null;

const clientKeys = async () => {
  if (cache && Date.now() - cache.loadedAt < CACHE_TTL_MS) return cache;
  const rows: { id: string; name: string }[] = await AppDataSource.query(
    `SELECT id, name FROM clients`,
  );
  const byName = new Map<string, string | null>();
  for (const row of rows) {
    const key = normalize(row.name);
    byName.set(key, byName.has(key) ? null : row.id);
  }
  cache = {
    loadedAt: Date.now(),
    clients: rows.map((row) => ({ id: row.id, name: row.name, slug: slugify(row.name) })),
    byName,
  };
  return cache;
};

const one = async (sql: string, params: unknown[]): Promise<Record<string, string> | undefined> => {
  const rows = await AppDataSource.query(sql, params);
  return rows.length === 1 ? rows[0] : undefined;
};

export interface EmailLinks {
  clientId: string | null;
  contractId: string | null;
}

export const linkEmail = async (input: {
  externalAddress: string;
  subject: string | null;
  body: string | null;
  threadKey: string;
}): Promise<EmailLinks> => {
  const text = `${input.subject ?? ""}\n${input.body ?? ""}`;

  const contractRef = text.match(/CT-(?:IDF|LY)-\d+/)?.[0];
  if (contractRef) {
    const contract = await one(`SELECT id, client_id FROM contracts WHERE reference = $1`, [
      contractRef,
    ]);
    if (contract) return { clientId: contract.client_id, contractId: contract.id };
  }

  const byEmail = await one(`SELECT id FROM clients WHERE lower(email) = lower($1)`, [
    input.externalAddress,
  ]);
  if (byEmail) return { clientId: byEmail.id, contractId: null };

  const invoiceRef = text.match(/\b(?:FA\d{4}-\d+|LY-F\d{4}-\d+)\b/)?.[0];
  if (invoiceRef) {
    const invoice = await one(
      `SELECT client_id FROM invoices WHERE reference = $1 AND client_id IS NOT NULL`,
      [invoiceRef],
    );
    if (invoice) return { clientId: invoice.client_id, contractId: null };
  }

  const keys = await clientKeys();
  const nameInSubject = input.subject?.match(/panne (.+)$/i)?.[1];
  const byName = nameInSubject ? keys.byName.get(normalize(nameInSubject)) : undefined;
  if (byName) return { clientId: byName, contractId: null };

  const domain = input.externalAddress.split("@")[1]?.replace(/\.[a-z]+$/i, "");
  if (domain) {
    const key = slugify(domain);
    const matches = key.length >= 8 ? keys.clients.filter((c) => c.slug.startsWith(key)) : [];
    if (matches.length === 1) return { clientId: matches[0].id, contractId: null };
  }

  const sameThread = await AppDataSource.query(
    `SELECT client_id FROM emails WHERE thread_key = $1 AND client_id IS NOT NULL LIMIT 1`,
    [input.threadKey],
  );
  return { clientId: sameThread[0]?.client_id ?? null, contractId: null };
};
