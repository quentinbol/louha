import { notFound } from "../../common/http-error";
import { AppDataSource } from "../../database/data-source";

/** Read-only lookups used by the MCP tools (on top of the brain service). */

type Row = Record<string, unknown>;
const query = <T = Row>(sql: string, params: unknown[] = []) =>
  AppDataSource.query(sql, params) as Promise<T[]>;

export const truncate = (text: unknown, max = 300) =>
  typeof text === "string" && text.length > max ? `${text.slice(0, max)}…` : text;

export interface SearchHit {
  id: string;
  title: string;
  kind: "client" | "contract" | "document";
}

/** Clients (name, reference, SIRET, city), contracts (reference) and documents (title, content). */
export const searchAll = async (text: string, limit: number): Promise<SearchHit[]> => {
  const like = `%${text}%`;
  const [clients, contracts, documents] = await Promise.all([
    query<{ reference: string; name: string; city: string | null; branch: string }>(
      `SELECT reference, name, city, branch FROM clients
       WHERE name ILIKE $1 OR reference ILIKE $1 OR siret = $2 OR city ILIKE $1 OR brand ILIKE $1
       ORDER BY name LIMIT $3`,
      [like, text.replace(/\s/g, ""), limit],
    ),
    query<{ reference: string; tier: string; status: string; client: string }>(
      `SELECT c.reference, c.tier, c.status, cl.name AS client FROM contracts c
       JOIN clients cl ON cl.id = c.client_id
       WHERE c.reference ILIKE $1 OR cl.name ILIKE $1 ORDER BY c.reference LIMIT $2`,
      [like, limit],
    ),
    query<{ slug: string; title: string; kind: string }>(
      `SELECT slug, title, kind FROM documents
       WHERE language = 'en' AND (title ILIKE $1 OR content ILIKE $1) ORDER BY slug LIMIT $2`,
      [like, limit],
    ),
  ]);

  return [
    ...clients.map((c) => ({
      id: `client:${c.reference}`,
      title: `${c.name} — ${c.city ?? ""} (${c.branch}, ${c.reference})`,
      kind: "client" as const,
    })),
    ...contracts.map((c) => ({
      id: `contract:${c.reference}`,
      title: `Contrat ${c.reference} — ${c.client} (${c.tier}, ${c.status})`,
      kind: "contract" as const,
    })),
    ...documents.map((d) => ({
      id: `document:${d.slug}`,
      title: `${d.kind === "interview" ? "Interview" : "Memo"} — ${d.title}`,
      kind: "document" as const,
    })),
  ].slice(0, limit);
};

/** Client overview: identity, contracts, machines, recent and upcoming visits. */
export const getClientOverview = async (reference: string) => {
  const [client] = await query(
    `SELECT cl.reference, cl.branch, cl.name, cl.brand, cl.segment, cl.address, cl.postal_code, cl.city,
       cl.siret, cl.contact_name, cl.phone, cl.email, cl.is_active, cl.customer_since,
       (SELECT e.first_name || ' ' || e.last_name FROM employees e WHERE e.id = cl.sales_rep_id) AS sales_rep,
       cl.id
     FROM clients cl WHERE cl.reference = $1`,
    [reference],
  );
  if (!client) throw notFound(`Client ${reference} not found`);
  const id = client.id;

  const [contracts, equipment, recentVisits, upcomingVisits, otherBranch] = await Promise.all([
    query(
      `SELECT reference, tier, status, renewal, annual_price::float, start_date, end_date, last_renewal_date
       FROM contracts WHERE client_id = $1 ORDER BY end_date DESC`,
      [id],
    ),
    query(
      `SELECT type, COUNT(*)::int AS count, COUNT(contract_id)::int AS under_contract
       FROM equipment WHERE client_id = $1 GROUP BY type ORDER BY count DESC`,
      [id],
    ),
    query(
      `SELECT i.reference, COALESCE(i.scheduled_date, i.started_at::date) AS date, i.type, i.status, i.outcome,
         i.reported_symptom, i.report
       FROM interventions i WHERE i.client_id = $1 AND i.status NOT IN ('planifiee', 'en_cours', 'en_attente_piece')
       ORDER BY date DESC NULLS LAST LIMIT 10`,
      [id],
    ),
    query(
      `SELECT i.reference, i.scheduled_date, i.time_slot, i.type, i.status, i.dispatch_notes,
         (SELECT e.first_name || ' ' || e.last_name FROM employees e WHERE e.id = i.technician_id) AS technician
       FROM interventions i WHERE i.client_id = $1 AND i.status IN ('planifiee', 'en_cours', 'en_attente_piece')
       ORDER BY i.scheduled_date`,
      [id],
    ),
    query(`SELECT reference, name, branch FROM clients WHERE siret = $1 AND id <> $2`, [
      client.siret,
      id,
    ]),
  ]);

  const { id: _, ...identity } = client;
  return {
    client: identity,
    sameCompanyInOtherBranch: otherBranch,
    contracts,
    equipmentByType: equipment,
    recentVisits: recentVisits.map((v) => ({ ...v, report: truncate(v.report, 200) })),
    upcomingVisits,
  };
};

/** Scheduled visits (Dec 1–5 2026 in the data) with the client's contract situation. */
export const getSchedule = async (date: string, branch?: string, technician?: string) => {
  return query(
    `
    SELECT i.reference, i.scheduled_date, i.time_slot, i.branch, i.type, i.priority, i.status,
      i.dispatch_notes,
      e.reference AS technician_id, e.first_name || ' ' || e.last_name AS technician,
      cl.reference AS client_reference, cl.name AS client, cl.city,
      (SELECT eq.reference || ' · ' || eq.type FROM equipment eq WHERE eq.id = i.equipment_id) AS machine,
      CASE
        WHEN EXISTS (SELECT 1 FROM contracts c WHERE c.client_id = i.client_id AND c.status = 'actif') THEN 'sous_contrat'
        WHEN EXISTS (SELECT 1 FROM contracts c WHERE c.client_id = i.client_id AND c.status = 'echu_non_renouvele') THEN 'contrat_echu'
        ELSE 'sans_contrat'
      END AS contract_situation,
      (SELECT COUNT(*) FROM interventions d WHERE d.client_id = i.client_id AND d.type = 'depannage'
        AND COALESCE(d.scheduled_date, d.started_at::date) > i.scheduled_date - 365)::int AS breakdowns_last_12_months
    FROM interventions i
    JOIN clients cl ON cl.id = i.client_id
    LEFT JOIN employees e ON e.id = i.technician_id
    WHERE i.scheduled_date = $1::date
      AND i.status IN ('planifiee', 'en_cours', 'en_attente_piece')
      AND ($2::text IS NULL OR i.branch = $2)
      AND ($3::text IS NULL OR e.reference = $3 OR (e.first_name || ' ' || e.last_name) ILIKE '%' || $3 || '%')
    ORDER BY i.time_slot, technician`,
    [date, branch ?? null, technician ?? null],
  );
};

/** One document (memo or interview), English version by default. */
export const getDocument = async (slug: string, language = "en") => {
  const [document] = await query(
    `SELECT slug, kind, language, title, content FROM documents WHERE slug = $1
     ORDER BY (language = $2) DESC LIMIT 1`,
    [slug, language],
  );
  if (!document) throw notFound(`Document ${slug} not found`);
  return document;
};

export const listDocuments = () =>
  query(`SELECT slug, kind, title FROM documents WHERE language = 'en' ORDER BY kind, slug`);

export interface EmailSearch {
  query?: string;
  client?: string;
  contract?: string;
  direction?: "inbound" | "outbound";
  unanswered: boolean;
  limit: number;
}

const EMAIL_COLUMNS = `e.id, e.reference, e.direction, to_char(e.sent_at, 'YYYY-MM-DD HH24:MI') AS "sentAt",
  e.from_address AS "from", e.to_address AS "to", e.subject, e.category, e.answered,
  (SELECT json_build_object('reference', cl.reference, 'name', cl.name, 'email', cl.email)
    FROM clients cl WHERE cl.id = e.client_id) AS client,
  (SELECT c.reference FROM contracts c WHERE c.id = e.contract_id) AS contract`;

export const listEmails = (search: EmailSearch) =>
  query(
    `SELECT ${EMAIL_COLUMNS}, left(e.body, 200) AS extract FROM emails e
     WHERE ($1::text IS NULL OR concat_ws(' ', e.subject, e.body, e.from_address, e.to_address) ILIKE '%' || $1 || '%')
       AND ($2::text IS NULL OR e.client_id = (SELECT id FROM clients WHERE reference = $2))
       AND ($3::text IS NULL OR e.contract_id = (SELECT id FROM contracts WHERE reference = $3))
       AND ($4::text IS NULL OR e.direction = $4)
       AND (NOT $5::boolean OR (e.direction = 'inbound' AND e.answered = false))
     ORDER BY e.sent_at DESC LIMIT $6`,
    [
      search.query ?? null,
      search.client ?? null,
      search.contract ?? null,
      search.direction ?? null,
      search.unanswered,
      search.limit,
    ],
  );

/** An email and the others of its conversation, oldest first. */
export const getEmailThread = async (id: string) => {
  const [email] = await query(
    `SELECT ${EMAIL_COLUMNS}, left(e.body, 20000) AS body, e.attachments, e.thread_key FROM emails e
     WHERE e.id::text = $1 OR e.reference = $1`,
    [id],
  );
  if (!email) throw notFound(`Email ${id} not found`);
  const { thread_key, ...rest } = email;
  const otherMessages = await query(
    `SELECT ${EMAIL_COLUMNS}, left(e.body, 3000) AS body FROM emails e
     WHERE e.thread_key = $1 AND e.id <> $2 ORDER BY e.sent_at DESC LIMIT 10`,
    [thread_key, email.id],
  );
  return { ...rest, otherMessages: otherMessages.reverse() };
};
