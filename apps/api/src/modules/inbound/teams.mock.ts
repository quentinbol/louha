import { HttpError } from "../../common/http-error";
import { AppDataSource } from "../../database/data-source";
import { TeamsMessage } from "../../database/entities";
import { graphConfigured } from "./graph.client";

/**
 * Teams simulation, until a Microsoft 365 tenant is connected: messages are stored exactly like
 * the Graph sync stores them (external_id set, so they count as live), and everything downstream
 * reads them the same way (deadline job, chat, MCP). Turned off as soon as Graph is configured.
 */

export const teamsMockEnabled = !graphConfigured;

/** Realistic channel traffic: some messages carry a deadline, others are chatter to ignore. */
const SCRIPT: { channel: string; author: string; text: string }[] = [
  {
    channel: "#commerce",
    author: "Rachid Masson",
    text: "@Bastien la proposition de renouvellement pour Au Fournil Doré Gare 34 (CT-IDF-0751) doit partir avant vendredi, leur contrat se termine le 31/12",
  },
  {
    channel: "#dispatch-idf",
    author: "Isabelle Collet",
    text: "Chambre froide en panne chez Maison Vasseur Sud 33, le client demande un passage demain avant 10h. Qui est dispo ?",
  },
  { channel: "#dispatch-idf", author: "Antoine Lemaire", text: "ok pour moi après mon chantier" },
  {
    channel: "#magasin",
    author: "Bruno Schneider",
    text: "Compresseur commandé pour l'intervention chez Maison Vasseur Sud 33, livraison prévue lundi. À confirmer au client d'ici là",
  },
  { channel: "#commerce", author: "Karine Laine", text: "le devis DV25-01801 est parti ?" },
  {
    channel: "#direction",
    author: "Julie Laine",
    text: "Point contrats à risque lundi 9h avec Rachid et Bastien : préparez la liste des échéances de janvier",
  },
  {
    channel: "#lyon",
    author: "Laurent Olivier",
    text: "Maison Vasseur II 18 nous a réécrit, ils ne sont plus sous contrat depuis juillet. Il faut les rappeler d'ici mercredi avec une offre Confort",
  },
  { channel: "#general", author: "Stéphane Remy", text: "Bonne fin de semaine à tous !" },
];

const employeeId = async (name: string): Promise<string | null> => {
  const rows = await AppDataSource.query(
    `SELECT id FROM employees WHERE lower(first_name || ' ' || last_name) = lower($1) ORDER BY left_on NULLS FIRST LIMIT 1`,
    [name.trim()],
  );
  return rows[0]?.id ?? null;
};

const store = async (message: { channel: string; author: string; text: string }) => {
  const channel = message.channel.startsWith("#") ? message.channel : `#${message.channel}`;
  const [row] = await AppDataSource.createQueryBuilder()
    .insert()
    .into(TeamsMessage)
    .values({
      externalId: `mock-${crypto.randomUUID()}`,
      channel: channel.slice(0, 120),
      // Paris wall time, like the other dates of the app.
      sentAt: () => `(now() AT TIME ZONE 'Europe/Paris')`,
      authorId: await employeeId(message.author),
      authorName: message.author.slice(0, 120),
      text: message.text.trim(),
      replyToId: null,
    })
    .returning(["id"])
    .execute()
    .then((result) => result.raw as { id: string }[]);
  return { id: row.id, channel, author: message.author, text: message.text.trim() };
};

/** Delivers a typed message, or the next `count` messages of the script. */
export const deliverMockMessages = async (input: {
  channel?: string;
  author?: string;
  text?: string;
  count?: number;
}) => {
  if (!teamsMockEnabled)
    throw new HttpError(409, "Microsoft Teams is connected: the simulation is off");
  if (input.text?.trim()) {
    return [
      await store({
        channel: input.channel ?? "#general",
        author: input.author ?? "Louha",
        text: input.text,
      }),
    ];
  }
  const [{ delivered }] = await AppDataSource.query(
    `SELECT COUNT(*)::int AS delivered FROM teams_messages WHERE external_id LIKE 'mock-%'`,
  );
  const count = Math.min(Math.max(input.count ?? 1, 1), SCRIPT.length);
  const messages = [];
  for (let i = 0; i < count; i += 1)
    messages.push(await store(SCRIPT[(delivered + i) % SCRIPT.length]));
  return messages;
};
