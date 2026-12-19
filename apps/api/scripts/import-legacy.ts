/**
 * One-time import of the legacy Brévane exports (CSV / JSONL / Markdown) into PostgreSQL.
 *
 * Usage: bun run db:import [path/to/data] [--reset]
 *   path   folder containing SCHEMA.json (or DATA_DIR env, default: <repo>/data/data)
 *   --reset  wipe every table except users, email templates and AI conversations first (refused otherwise if the database already has data)
 *
 * Paris (Sellsy/Sage) and Lyon (EBP/paper) exports are normalized into the same tables.
 * Legacy IDs are kept in each table's `reference` column.
 */
import { randomUUID as uuid } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { parse } from "csv-parse/sync";
import type { EntityTarget, ObjectLiteral, QueryRunner } from "typeorm";
import { endOfTerm } from "../src/common/dates";
import { categorizeEmail as categorize, normalize } from "../src/common/text";
import { AppDataSource } from "../src/database/data-source";
import {
  AiConversation,
  AiMessage,
  Call,
  Client,
  Contract,
  Document,
  Email,
  EmailTemplate,
  Employee,
  Equipment,
  Intervention,
  InterventionPart,
  Invoice,
  Part,
  Quote,
  TeamsMessage,
  TechnicianShift,
  User,
  VanStockItem,
  WarrantyClaim,
} from "../src/database/entities";
import type { Branch } from "../src/database/enums";

type Row = Record<string, string>;

const newId = (): string => uuid();
type RefMap = Map<string, string>;

const args = process.argv.slice(2);
const reset = args.includes("--reset");
const dataDir = resolve(
  args.find((arg) => !arg.startsWith("--")) ??
    Bun.env.DATA_DIR ??
    join(import.meta.dir, "../../../data/data"),
);

// ---------------------------------------------------------------------------
// Parsing helpers
// ---------------------------------------------------------------------------

const readCsv = (file: string): Row[] => {
  const content = readFileSync(join(dataDir, file), "utf8").replace(/^﻿/, "");
  const header = content.slice(0, content.indexOf("\n"));
  const delimiter = header.split(";").length > header.split(",").length ? ";" : ",";
  return parse(content, { columns: true, delimiter, skip_empty_lines: true, relax_quotes: true });
};

const readJsonl = <T>(file: string): T[] =>
  readFileSync(join(dataDir, file), "utf8")
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => JSON.parse(line) as T);

/** Trimmed string, or null when blank. */
const str = (value?: string | null): string | null => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

/** "1 140,00" / "12.34" / "0,15" -> number */
const num = (value?: string | null): number | null => {
  const raw = str(value)
    ?.replace(/[\s  ]/g, "")
    .replace(",", ".");
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
};

const int = (value?: string | null): number | null => {
  const parsed = num(value);
  return parsed === null ? null : Math.round(parsed);
};

/** "2024-12-01" / "01/12/2024" / "01/12/24" -> "2024-12-01" */
const date = (value?: string | null): string | null => {
  const raw = str(value);
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  const match = raw.match(/^(\d{2})\/(\d{2})\/(\d{4}|\d{2})\b/);
  if (!match) return null;
  const [, day, month, year] = match;
  const fullYear = year.length === 2 ? `${Number(year) > 50 ? "19" : "20"}${year}` : year;
  return `${fullYear}-${month}-${day}`;
};

/** "2024-12-01 08:19" / "01/12/2024 08:43" -> "2024-12-01 08:19:00" */
const timestamp = (value?: string | null): string | null => {
  const raw = str(value);
  if (!raw) return null;
  const day = date(raw);
  const time = raw.match(/[ T](\d{2}:\d{2}(?::\d{2})?)/)?.[1];
  if (!day) return null;
  return `${day} ${time ? (time.length === 5 ? `${time}:00` : time) : "00:00:00"}`;
};

/** "1h16" -> 76, "45" -> 45 */
const minutes = (value?: string | null): number | null => {
  const raw = str(value);
  if (!raw) return null;
  const match = raw.match(/^(\d+)h(\d{0,2})$/i);
  if (match) return Number(match[1]) * 60 + Number(match[2] || 0);
  return int(raw);
};

const yes = (value?: string | null): boolean =>
  ["oui", "yes", "true", "1"].includes(str(value)?.toLowerCase() ?? "");

const siteToBranch = (site?: string | null): Branch =>
  str(site)?.startsWith("V") ? "lyon" : "paris";

/** snake_case code: "échu non renouvelé" -> "echu_non_renouvele" */
const code = (value?: string | null): string | null => {
  const raw = str(value);
  if (!raw) return null;
  return raw
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[()]/g, "")
    .trim()
    .replace(/[\s-]+/g, "_");
};

/** Words used on Lyon paper slips -> equipment type in the installed base. */
const MACHINE_WORDS: Record<string, string> = {
  "l'armoire froide": "Armoire réfrigérée",
  "l'armoire positive": "Armoire réfrigérée",
  "le frigo": "Armoire réfrigérée",
  "la vitrine": "Vitrine réfrigérée",
  "la vitrine patisserie": "Vitrine réfrigérée",
  "la vitrine refrigeree": "Vitrine réfrigérée",
  "la chambre froide": "Chambre froide positive",
  "la chambre froide +": "Chambre froide positive",
  "la cf positive": "Chambre froide positive",
  "la chambre froide negative": "Chambre froide négative",
  "la cf neg": "Chambre froide négative",
  "le congelateur (chambre)": "Chambre froide négative",
  "la saladette": "Saladette / table réfrigérée",
  "la table froide": "Saladette / table réfrigérée",
  "le tour refrigere": "Saladette / table réfrigérée",
  "la plonge": "Lave-vaisselle à capot",
  "le lave-vaisselle": "Lave-vaisselle à capot",
  "le lave vaisselle a capot": "Lave-vaisselle à capot",
  "la machine a glace": "Machine à glaçons",
  "la machine a glacons": "Machine à glaçons",
  "le four": "Four mixte",
  "le four mixte": "Four mixte",
  "le groupe froid": "Groupe de condensation",
  "le groupe sur le toit": "Groupe de condensation",
  "la hotte": "Hotte d'extraction",
  "l'extraction": "Hotte d'extraction",
  "le piano": "Fourneau / plaque",
  "la cellule": "Cellule de refroidissement",
  "la cellule de refroidissement": "Cellule de refroidissement",
};

const LYON_INTERVENTION_TYPES: Record<string, string> = {
  DEP: "depannage",
  RETOUR: "revisite",
  PREV: "preventive",
  "CTRL FLUIDE": "controle_etancheite",
  INSTAL: "installation",
  VISITE: "visite_devis",
};

const LYON_CHANNELS: Record<string, string> = {
  TEL: "telephone",
  MAIL: "email",
  COMM: "commercial",
  WHATSAPP: "whatsapp",
  WEB: "portail",
};

// ---------------------------------------------------------------------------
// Database helpers
// ---------------------------------------------------------------------------

const POSTGRES_MAX_PARAMS = 60_000;

const insert = async <T extends ObjectLiteral>(
  runner: QueryRunner,
  entity: EntityTarget<T>,
  rows: Record<string, unknown>[],
): Promise<void> => {
  if (rows.length === 0) return;
  const chunkSize = Math.max(
    1,
    Math.floor(POSTGRES_MAX_PARAMS / (Object.keys(rows[0]).length + 3)),
  );
  for (let i = 0; i < rows.length; i += chunkSize) {
    await runner.manager
      .createQueryBuilder()
      .insert()
      .into(entity)
      .values(rows.slice(i, i + chunkSize) as never)
      .updateEntity(false)
      .execute();
  }
};

/** Sets a self/circular foreign key after all rows exist: [rowId, targetId][] */
const link = async (
  runner: QueryRunner,
  table: string,
  column: string,
  pairs: [string, string][],
) => {
  const chunkSize = 10_000;
  for (let i = 0; i < pairs.length; i += chunkSize) {
    const chunk = pairs.slice(i, i + chunkSize);
    const values = chunk.map((_, j) => `($${j * 2 + 1}::uuid, $${j * 2 + 2}::uuid)`).join(", ");
    await runner.query(
      `UPDATE "${table}" t SET "${column}" = v.target FROM (VALUES ${values}) AS v(id, target) WHERE t.id = v.id`,
      chunk.flat(),
    );
  }
};

const refMap = (rows: { reference: string | null; id: string }[]): RefMap =>
  new Map(rows.filter((row) => row.reference).map((row) => [row.reference as string, row.id]));

const stats: Record<string, number> = {};
const warn = (key: string) => {
  stats[key] = (stats[key] ?? 0) + 1;
};

const step = async (label: string, fn: () => Promise<number>) => {
  const start = performance.now();
  const count = await fn();
  console.log(
    `  ${label.padEnd(22)} ${String(count).padStart(7)} rows  ${Math.round(performance.now() - start)} ms`,
  );
};

// ---------------------------------------------------------------------------
// Import
// ---------------------------------------------------------------------------

const run = async () => {
  readFileSync(join(dataDir, "SCHEMA.json")); // fail fast on a wrong path
  console.log(`Importing legacy data from ${dataDir}`);

  await AppDataSource.initialize();
  const runner = AppDataSource.createQueryRunner();
  await runner.connect();

  const KEPT_BY_RESET = [User, EmailTemplate, AiConversation, AiMessage];
  const tables = AppDataSource.entityMetadatas
    .filter((meta) => !KEPT_BY_RESET.some((entity) => entity === meta.target))
    .map((meta) => `"${meta.tableName}"`);
  const [{ count }] = await runner.query(`SELECT count(*)::int AS count FROM "clients"`);
  if (count > 0 && !reset) {
    throw new Error("The database already contains data. Re-run with --reset to wipe it first.");
  }

  await runner.startTransaction();
  try {
    if (reset) await runner.query(`TRUNCATE ${tables.join(", ")} CASCADE`);

    // Employees ---------------------------------------------------------------
    const employees = readCsv("rh/salaries.csv").map((r) => ({
      id: newId(),
      reference: r.matricule,
      firstName: r.prenom,
      lastName: r.nom,
      initials: str(r.initiales),
      jobTitle: str(r.poste),
      department: str(r.service),
      branch: siteToBranch(r.site),
      managerRef: str(r.manager),
      hiredOn: date(r.date_entree),
      leftOn: date(r.date_sortie),
      contractType: str(r.contrat),
      ftePercent: int(r.temps_travail_pct),
      technicalLevel: str(r.niveau_technique),
      annualCostBand: str(r.cout_annuel_charge_tranche),
      email: str(r.email),
    }));
    const employeeIds = refMap(employees);

    /**
     * Lyon exports only carry 3-letter initials, and some are shared by several people.
     * Narrow down by department, then by employment dates, then by who was on shift that day.
     */
    const workingOn = new Set(
      readCsv("rh/planning_techniciens.csv")
        .filter((r) => r.statut === "travail")
        .map((r) => `${r.matricule}|${date(r.date)}`),
    );
    const resolveInitials = (
      initials: string | null | undefined,
      { departments, branch, on }: { departments: string[]; branch?: Branch; on?: string | null },
      warning: string,
    ): string | null => {
      const key = str(initials);
      if (!key) return null;
      let candidates = employees.filter(
        (e) =>
          e.initials === key &&
          departments.includes(e.department ?? "") &&
          (!branch || e.branch === branch),
      );
      if (candidates.length > 1 && on) {
        candidates = candidates.filter(
          (e) => (!e.hiredOn || e.hiredOn <= on) && (!e.leftOn || e.leftOn >= on),
        );
      }
      if (candidates.length > 1 && on) {
        const onShift = candidates.filter((e) => workingOn.has(`${e.reference}|${on}`));
        if (onShift.length > 0) candidates = onShift;
      }
      if (candidates.length !== 1) {
        warn(warning);
        return null;
      }
      return candidates[0].id;
    };

    await step("employees", async () => {
      await insert(
        runner,
        Employee,
        employees.map(({ managerRef: _, ...e }) => e),
      );
      await link(
        runner,
        "employees",
        "manager_id",
        employees
          .filter((e) => e.managerRef && employeeIds.has(e.managerRef))
          .map((e) => [e.id, employeeIds.get(e.managerRef as string) as string]),
      );
      return employees.length;
    });

    // Clients -----------------------------------------------------------------
    const parisClients = readCsv("crm/clients_idf_sellsy.csv");
    const segments = new Map(parisClients.map((r) => [r.segment.toUpperCase(), r.segment]));
    const clients = [
      ...parisClients.map((r) => ({
        id: newId(),
        reference: r.id_client,
        branch: "paris" as Branch,
        name: r.raison_sociale,
        brand: str(r.enseigne_groupe),
        segment: str(r.segment),
        address: str(r.adresse),
        postalCode: str(r.code_postal),
        city: str(r.ville),
        siret: str(r.siret)?.replace(/\s/g, "") ?? null,
        contactName: str(r.contact_principal),
        phone: str(r.telephone),
        email: str(r.email),
        salesRepId: employeeIds.get(r.commercial_id) ?? null,
        creditLimit: null,
        isActive: r.statut === "actif",
        customerSince: date(r.date_creation),
      })),
      ...readCsv("crm/clients_lyon_ebp.csv").map((r) => ({
        id: newId(),
        reference: r.Code,
        branch: "lyon" as Branch,
        name: r.Nom,
        brand: null,
        segment: segments.get(r["Catégorie"]?.toUpperCase()) ?? str(r["Catégorie"]),
        address: str(r["Adresse 1"]),
        postalCode: str(r.CP),
        city: str(r.Ville),
        siret: str(r.Siret)?.replace(/\s/g, "") ?? null,
        contactName: null,
        phone: str(r["Tél"]),
        email: null,
        salesRepId: resolveInitials(
          r["Représentant"],
          { departments: ["Commerce"] },
          "lyon_sales_rep_unresolved",
        ),
        creditLimit: num(r["Encours autorisé"]),
        isActive: yes(r.Actif),
        customerSince: date(r["Date création"]),
      })),
    ];
    const clientIds = refMap(clients);
    const clientBranches = new Map(clients.map((c) => [c.id, c.branch]));
    await step("clients", async () => {
      await insert(runner, Client, clients);
      return clients.length;
    });

    // Contracts ---------------------------------------------------------------
    const contracts = readCsv("contrats/contrats_maintenance.csv").map((r) => {
      const startDate = date(r.date_debut) as string;
      const lastRenewalDate = date(r.dernier_renouvellement);
      // Active contracts have no end date in the export: it is the end of the current yearly term.
      const endDate = date(r.date_fin) ?? endOfTerm(lastRenewalDate ?? startDate);
      return {
        id: newId(),
        reference: r.contrat_id,
        branch: clientBranches.get(clientIds.get(r.client_ref) as string) as Branch,
        clientId: clientIds.get(r.client_ref) as string,
        tier: code(r.formule),
        startDate,
        renewal: code(r.reconduction),
        annualPrice: num(r.prix_annuel_ht) as number,
        equipmentCount: int(r.nb_equipements) ?? 0,
        endDate,
        status: code(r.statut),
        lastRenewalDate,
      };
    });
    const contractsById = new Map(contracts.map((c) => [c.id, c]));
    /** Contract covering a date, if any. */
    const contractOn = (contractId: string | null, on: string | null): string | null => {
      const contract = contractId ? contractsById.get(contractId) : undefined;
      if (!contract || !on) return null;
      return contract.startDate <= on && contract.endDate >= on ? contract.id : null;
    };
    const contractIds = refMap(contracts);
    await step("contracts", async () => {
      await insert(runner, Contract, contracts);
      return contracts.length;
    });

    // Parts (catalogue + warehouse stock) --------------------------------------
    const warehouse = new Map(readCsv("stock/stock_magasins.csv").map((r) => [r.ref, r]));
    const parts = readCsv("stock/catalogue_pieces.csv").map((r) => {
      const stock = warehouse.get(r.ref);
      return {
        id: newId(),
        reference: r.ref,
        label: r.libelle,
        family: str(r.famille),
        brand: str(r.marque),
        purchasePrice: num(r.prix_achat_ht),
        salePrice: num(r.prix_vente_ht),
        stockParis: int(stock?.stock_gennevilliers) ?? 0,
        stockLyon: int(stock?.stock_venissieux) ?? 0,
        reorderThreshold: int(stock?.seuil_reappro) ?? 0,
      };
    });
    const partIds = refMap(parts);
    await step("parts", async () => {
      await insert(runner, Part, parts);
      return parts.length;
    });

    // Equipment ---------------------------------------------------------------
    const equipment = readCsv("parc/parc_equipements.csv").map((r) => ({
      id: newId(),
      reference: r.equipement_id,
      clientId: clientIds.get(r.client_ref) as string,
      type: r.type,
      brand: str(r.marque),
      model: str(r.modele),
      serialNumber: str(r.numero_serie),
      commissionedOn: date(r.date_mise_en_service),
      soldByBrevane: str(r.vendu_par_brevane) ? yes(r.vendu_par_brevane) : null,
      refrigerant: str(r.fluide),
      refrigerantChargeKg: num(r.charge_kg),
      contractId: contractIds.get(r.contrat_id) ?? null,
      lastLeakCheckOn: date(r.dernier_controle_etancheite),
      location: str(r.localisation),
    }));
    const equipmentIds = refMap(equipment);
    const equipmentById = new Map(equipment.map((e) => [e.id, e]));
    const equipmentByClient = new Map<string, typeof equipment>();
    for (const e of equipment) {
      equipmentByClient.set(e.clientId, [...(equipmentByClient.get(e.clientId) ?? []), e]);
    }
    const locations = [...new Set(equipment.map((e) => e.location).filter((l) => l !== null))]
      .map((location) => ({ location, key: normalize(location) }))
      .sort((a, b) => b.key.length - a.key.length);

    /** Lyon slips describe machines in words ("la machine à glaçons cave"): find the client's matching machine. */
    const matchMachine = (clientId: string, label: string): string | null => {
      const text = normalize(label);
      const place = locations.find(({ key }) => text.endsWith(` ${key}`));
      const words = place ? text.slice(0, -place.key.length - 1).trim() : text;
      const type = MACHINE_WORDS[words];
      if (!type) return null;
      const candidates = (equipmentByClient.get(clientId) ?? []).filter(
        (e) => e.type === type && (!place || e.location === place.location),
      );
      return candidates.length === 1 ? candidates[0].id : null;
    };

    await step("equipment", async () => {
      await insert(runner, Equipment, equipment);
      return equipment.length;
    });

    // Quotes (linked to interventions afterwards) ------------------------------
    const quoteRows = readCsv("commerce/devis.csv");
    const quotes = quoteRows.map((r) => ({
      id: newId(),
      reference: r.devis_id,
      branch: siteToBranch(r.agence),
      clientId: clientIds.get(r.client_ref) as string,
      subject: r.objet,
      origin: str(r.origine),
      amountExclVat: num(r.montant_ht) ?? 0,
      status: code(r.statut),
      requestedOn: date(r.date_demande),
      sentOn: date(r.date_envoi),
      respondedOn: date(r.date_reponse),
      draftedById: employeeIds.get(r.redige_par) ?? null,
    }));
    const quoteIds = refMap(quotes);
    await step("quotes", async () => {
      await insert(runner, Quote, quotes);
      return quotes.length;
    });

    // Interventions: Paris history + Lyon history + Dec 1–5 schedule -----------
    const parents: { id: string; parentRef: string | null }[] = [];
    const seen = new Set<string>();
    const parisInterventions = readCsv("interventions/interventions_idf.csv").flatMap((r) => {
      if (seen.has(r.intervention_id)) {
        warn("paris_duplicate_interventions_skipped");
        return [];
      }
      seen.add(r.intervention_id);
      const id = newId();
      const origin = str(r.intervention_origine);
      const quoteId = origin ? (quoteIds.get(origin) ?? null) : null;
      parents.push({ id, parentRef: quoteId ? null : origin });
      return [
        {
          id,
          reference: r.intervention_id,
          branch: "paris" as Branch,
          clientId: clientIds.get(r.client_ref) as string,
          equipmentId: equipmentIds.get(r.equipement_id) ?? null,
          equipmentLabel: null,
          contractId: contractIds.get(r.contrat_id) ?? null,
          technicianId: employeeIds.get(r.technicien) ?? null,
          quoteId,
          type: r.type,
          status: r.statut,
          priority: str(r.priorite),
          channel: str(r.canal),
          requestedAt: timestamp(r.date_demande),
          scheduledDate: date(r.debut_intervention),
          timeSlot: null,
          startedAt: timestamp(r.debut_intervention),
          travelMinutes: int(r.trajet_min),
          onSiteMinutes: int(r.duree_sur_site_min),
          equipmentCount: int(r.nb_equipements),
          reportedSymptom: str(r.symptome_client),
          outcome: code(r.resultat),
          faultCode: str(r.code_panne),
          report: str(r.compte_rendu),
          dispatchNotes: null,
          awaitedPartId: null,
        },
      ];
    });

    const lyonInterventions = readCsv("interventions/interventions_lyon.csv").map((r) => {
      const clientId = clientIds.get(r["Code client"]) as string;
      const machine = str(r["Matériel"]);
      let equipmentId = machine ? (equipmentIds.get(machine) ?? null) : null;
      if (machine && !equipmentId) {
        equipmentId = matchMachine(clientId, machine);
        warn(equipmentId ? "lyon_machine_text_matched" : "lyon_machine_text_unmatched");
      }
      const scheduledDate = date(r["Date interv"]);
      // Lyon slips have no contract field: use the machine's contract if it covered the visit date.
      const contractId = equipmentId
        ? contractOn(equipmentById.get(equipmentId)?.contractId ?? null, scheduledDate)
        : null;
      const id = newId();
      parents.push({ id, parentRef: null });
      return {
        id,
        reference: r["N° bon"],
        branch: "lyon" as Branch,
        clientId,
        equipmentId,
        equipmentLabel: machine && !equipmentIds.has(machine) ? machine : null,
        contractId,
        technicianId: resolveInitials(
          r.Tech,
          { departments: ["Technique", "Installation"], branch: "lyon", on: scheduledDate },
          "lyon_technician_unresolved",
        ),
        quoteId: null,
        type: LYON_INTERVENTION_TYPES[r.Type] ?? code(r.Type),
        status: code(r.Etat),
        priority: str(r.Prio),
        channel: LYON_CHANNELS[str(r.Canal)?.toUpperCase() ?? ""] ?? null,
        requestedAt: timestamp(r["Date demande"]),
        scheduledDate,
        timeSlot: null,
        startedAt: null,
        travelMinutes: null,
        onSiteMinutes: minutes(r["Durée"]),
        equipmentCount: null,
        reportedSymptom: str(r["Panne signalée"]),
        outcome: code(r["Résultat"]),
        faultCode: null,
        report: str(r.Observations),
        dispatchNotes: null,
        awaitedPartId: null,
      };
    });

    const scheduled = readCsv("interventions/interventions_planifiees.csv").map((r) => {
      const id = newId();
      parents.push({ id, parentRef: str(r.intervention_origine) });
      return {
        id,
        reference: r.planif_id,
        branch: siteToBranch(r.agence),
        clientId: clientIds.get(r.client_ref) as string,
        equipmentId: equipmentIds.get(r.equipement_id) ?? null,
        equipmentLabel: null,
        contractId: contractOn(
          equipmentById.get(equipmentIds.get(r.equipement_id) ?? "")?.contractId ?? null,
          date(r.date_prevue),
        ),
        technicianId: employeeIds.get(r.technicien) ?? null,
        quoteId: null,
        type: r.type,
        status: r.statut,
        priority: str(r.priorite),
        channel: null,
        requestedAt: null,
        scheduledDate: date(r.date_prevue),
        timeSlot: str(r.creneau_prevu),
        startedAt: null,
        travelMinutes: null,
        onSiteMinutes: null,
        equipmentCount: null,
        reportedSymptom: null,
        outcome: null,
        faultCode: null,
        report: null,
        dispatchNotes: str(r.notes_dispatch),
        awaitedPartId: partIds.get(r.piece_attendue) ?? null,
      };
    });

    const interventions = [...parisInterventions, ...lyonInterventions, ...scheduled];
    const interventionIds = refMap(interventions);
    await step("interventions", async () => {
      await insert(runner, Intervention, interventions);
      const pairs: [string, string][] = [];
      for (const { id, parentRef } of parents) {
        if (!parentRef) continue;
        const parentId = interventionIds.get(parentRef);
        if (parentId) pairs.push([id, parentId]);
        else warn("intervention_origin_unresolved");
      }
      await link(runner, "interventions", "parent_intervention_id", pairs);
      return interventions.length;
    });

    await step("quotes → interventions", async () => {
      const pairs: [string, string][] = [];
      for (const r of quoteRows) {
        const ref = str(r.intervention_liee);
        if (!ref) continue;
        const interventionId = interventionIds.get(ref);
        if (interventionId) pairs.push([quoteIds.get(r.devis_id) as string, interventionId]);
        else warn("quote_intervention_unresolved");
      }
      await link(runner, "quotes", "intervention_id", pairs);
      return pairs.length;
    });

    // Parts used --------------------------------------------------------------
    await step("intervention_parts", async () => {
      const rows = readCsv("interventions/pieces_utilisees.csv").flatMap((r) => {
        const interventionId = interventionIds.get(r.intervention_id);
        if (!interventionId) {
          warn("parts_used_intervention_unresolved");
          return [];
        }
        return [
          {
            interventionId,
            partId: partIds.get(r.ref_piece) as string,
            quantity: int(r.quantite) ?? 1,
            source: str(r.origine),
          },
        ];
      });
      await insert(runner, InterventionPart, rows);
      return rows.length;
    });

    // Invoices ----------------------------------------------------------------
    const invoiceClientIds = new Map<string, string>();
    await step("invoices", async () => {
      const interventionOf = (ref?: string | null) => {
        const key = str(ref);
        if (!key) return null;
        const id = interventionIds.get(key) ?? null;
        if (!id) warn("invoice_intervention_unresolved");
        return id;
      };
      // Some Paris invoices only carry the customer name.
      const parisByName = new Map<string, string | null>();
      for (const c of clients.filter((c) => c.branch === "paris")) {
        const key = normalize(c.name);
        parisByName.set(key, parisByName.has(key) ? null : c.id);
      }
      const clientByName = (label?: string | null): string | null => {
        const name = str(label);
        if (!name) return null;
        const id = parisByName.get(normalize(name)) ?? null;
        warn(id ? "paris_invoice_client_matched_by_name" : "paris_invoice_client_unmatched");
        return id;
      };

      // Lyon contract invoices have no contract number: match the client's contract by price and period.
      const contractsByClient = new Map<string, typeof contracts>();
      for (const c of contracts) {
        contractsByClient.set(c.clientId, [...(contractsByClient.get(c.clientId) ?? []), c]);
      }
      const lyonContractInvoice = (
        clientId: string | undefined,
        amount: number,
        on: string | null,
      ) => {
        const candidates = (clientId ? (contractsByClient.get(clientId) ?? []) : []).filter(
          (c) => c.annualPrice === amount,
        );
        const covering = candidates.filter((c) => on && c.startDate <= on && c.endDate >= on);
        const match =
          covering.length === 1 ? covering[0] : candidates.length === 1 ? candidates[0] : null;
        warn(match ? "lyon_contract_invoice_matched" : "lyon_contract_invoice_unmatched");
        return match?.id ?? null;
      };

      const rows = [
        ...readCsv("finance/factures_idf_sage.csv").map((r) => ({
          reference: r.numero,
          branch: "paris" as Branch,
          clientId: clientIds.get(r.client_ref) ?? clientByName(r.client_libelle),
          clientLabel: str(r.client_libelle),
          category: code(r.nature),
          interventionId: interventionOf(r.intervention_id),
          contractId: contractIds.get(r.contrat_id) ?? null,
          issuedOn: date(r.date_facture),
          amountExclVat: num(r.montant_ht) ?? 0,
          vatAmount: num(r.tva) ?? 0,
          amountInclVat: num(r.montant_ttc) ?? 0,
          dueOn: date(r.date_echeance),
          paidOn: date(r.date_reglement),
          reminderCount: int(r.nb_relances) ?? 0,
        })),
        ...readCsv("finance/factures_lyon_ebp.csv").map((r) => {
          const excl = num(r["Total HT"]) ?? 0;
          const incl = num(r["Total TTC"]) ?? 0;
          return {
            reference: r["N° pièce"],
            branch: "lyon" as Branch,
            clientId: clientIds.get(r["Code client"]) ?? null,
            clientLabel: null,
            category: code(r.Nature),
            interventionId: interventionOf(r["Réf. bon"]),
            contractId:
              code(r.Nature) === "contrat"
                ? lyonContractInvoice(clientIds.get(r["Code client"]), excl, date(r.Date))
                : null,
            issuedOn: date(r.Date),
            amountExclVat: excl,
            vatAmount: Math.round((incl - excl) * 100) / 100,
            amountInclVat: incl,
            dueOn: date(r["Echéance"]),
            paidOn: date(r["Réglée le"]),
            reminderCount: int(r.Relances) ?? 0,
          };
        }),
      ];
      await insert(runner, Invoice, rows);
      for (const row of rows) {
        if (row.reference && row.clientId) invoiceClientIds.set(row.reference, row.clientId);
      }
      return rows.length;
    });

    // Warranty claims ---------------------------------------------------------
    await step("warranty_claims", async () => {
      const rows = readCsv("stock/garanties_constructeur.csv").map((r) => ({
        reference: r.demande_id,
        interventionId: interventionIds.get(r.intervention_id) ?? null,
        equipmentId: equipmentIds.get(r.equipement_id) ?? null,
        partId: partIds.get(r.ref_piece) ?? null,
        manufacturer: str(r.fabricant),
        claimedOn: date(r.date_demande),
        claimedAmount: num(r.montant_reclame_ht),
        status: code(r.statut),
        creditAmount: num(r.avoir_ht) ?? 0,
        filedById: employeeIds.get(r.saisi_par) ?? null,
      }));
      await insert(runner, WarrantyClaim, rows);
      return rows.length;
    });

    // Van stock ---------------------------------------------------------------
    await step("van_stock_items", async () => {
      // A part can appear twice for a van (kit line + off-kit line): merge them.
      const items = new Map<string, Record<string, string | number>>();
      for (const r of readCsv("stock/stock_vehicules.csv")) {
        const key = `${r.technicien}|${r.ref}`;
        const existing = items.get(key);
        if (existing) {
          warn("van_stock_lines_merged");
          existing.quantity = Number(existing.quantity) + (int(r.quantite) ?? 0);
          existing.targetQuantity = Math.max(
            Number(existing.targetQuantity),
            int(r.quantite_cible_kit) ?? 0,
          );
          continue;
        }
        items.set(key, {
          technicianId: employeeIds.get(r.technicien) as string,
          partId: partIds.get(r.ref) as string,
          quantity: int(r.quantite) ?? 0,
          targetQuantity: int(r.quantite_cible_kit) ?? 0,
        });
      }
      const rows = [...items.values()];
      await insert(runner, VanStockItem, rows);
      return rows.length;
    });

    // Technician roster -------------------------------------------------------
    await step("technician_shifts", async () => {
      const rows = readCsv("rh/planning_techniciens.csv").map((r) => ({
        technicianId: employeeIds.get(r.matricule) as string,
        date: date(r.date),
        status: r.statut,
        onCall: yes(r.astreinte),
      }));
      await insert(runner, TechnicianShift, rows);
      return rows.length;
    });

    // Calls -------------------------------------------------------------------
    await step("calls", async () => {
      const rows = readCsv("telephonie/appels_aircall.csv").map((r) => ({
        calledAt: timestamp(r.date_heure),
        queue: r.file,
        callerPhone: str(r.numero_appelant),
        clientId: clientIds.get(r.client_ref) ?? null,
        waitSeconds: int(r.attente_s) ?? 0,
        answered: yes(r.decroche),
        talkSeconds: int(r.duree_s) ?? 0,
        agentId: employeeIds.get(r.agent) ?? null,
        reason: str(r.motif),
        note: str(r.note),
      }));
      await insert(runner, Call, rows);
      return rows.length;
    });

    // Emails ------------------------------------------------------------------
    await step("emails", async () => {
      type RawEmail = {
        id: string;
        thread: string;
        boite: string;
        date: string;
        de: string;
        a: string;
        objet: string;
        corps: string;
        pieces_jointes: string[];
      };
      const raw = readJsonl<RawEmail>("messagerie/courriels.jsonl");

      // Ways to find the customer of a message, most reliable first.
      const contractsByRef = new Map(contracts.map((c) => [c.reference, c]));
      const clientsByEmail = new Map<string, string | null>();
      const clientsByName = new Map<string, string | null>();
      for (const c of clients) {
        if (c.email) {
          const key = c.email.toLowerCase();
          clientsByEmail.set(key, clientsByEmail.has(key) ? null : c.id);
        }
        const name = normalize(c.name);
        clientsByName.set(name, clientsByName.has(name) ? null : c.id);
      }

      // Customer domains are the client name without spaces/accents, sometimes cut short:
      // compta@maisonvasseurii18.fr -> "Maison Vasseur II 18".
      const slug = (value: string) => normalize(value).replace(/[^a-z0-9]/g, "");
      const clientSlugs = clients.map((c) => ({ id: c.id, slug: slug(c.name) }));
      const domainCache = new Map<string, string | null>();
      const clientByDomain = (address: string): string | null => {
        const domain = address.split("@")[1]?.replace(/\.[a-z]+$/, "");
        if (!domain || domain.startsWith("brevane")) return null;
        if (!domainCache.has(domain)) {
          const key = slug(domain);
          const matches = key.length >= 8 ? clientSlugs.filter((c) => c.slug.startsWith(key)) : [];
          domainCache.set(domain, matches.length === 1 ? matches[0].id : null);
        }
        return domainCache.get(domain) ?? null;
      };

      const rows = raw.map((m) => {
        const direction = m.de.endsWith("@brevane-fc.fr") ? "outbound" : "inbound";
        const text = `${m.objet ?? ""}\n${m.corps ?? ""}`;
        const contract = contractsByRef.get(text.match(/CT-(?:IDF|LY)-\d+/)?.[0] ?? "");
        const external = (direction === "inbound" ? m.de : m.a).toLowerCase();
        const invoiceRef = text.match(/\b(?:FA\d{4}-\d+|LY-F\d{4}-\d+)\b/)?.[0];
        const nameInSubject = m.objet?.match(/panne (.+)$/i)?.[1];
        const clientId =
          contract?.clientId ??
          clientsByEmail.get(external) ??
          (invoiceRef ? invoiceClientIds.get(invoiceRef) : undefined) ??
          (nameInSubject ? clientsByName.get(normalize(nameInSubject)) : undefined) ??
          clientByDomain(external) ??
          null;

        return {
          reference: m.id,
          threadKey: m.thread || m.id,
          mailbox: m.boite,
          direction,
          sentAt: timestamp(m.date) as string,
          fromAddress: m.de,
          toAddress: m.a,
          subject: str(m.objet),
          body: str(m.corps),
          attachments: m.pieces_jointes ?? [],
          clientId,
          contractId: contract?.id ?? null,
          category: categorize(direction, m.boite, text),
          answered: null as boolean | null,
        };
      });

      // A thread is one conversation with one customer: share the client found on any message.
      const threadClient = new Map<string, string>();
      for (const row of rows) if (row.clientId) threadClient.set(row.threadKey, row.clientId);
      for (const row of rows) {
        if (!row.clientId && threadClient.has(row.threadKey)) {
          row.clientId = threadClient.get(row.threadKey) as string;
          warn("email_client_from_thread");
        }
        if (!row.clientId && row.direction === "inbound") warn("email_inbound_client_unknown");
      }

      // Inbound message answered = Brévane wrote later in the same thread.
      const lastOutbound = new Map<string, string>();
      for (const row of rows) {
        if (row.direction !== "outbound") continue;
        const last = lastOutbound.get(row.threadKey);
        if (!last || row.sentAt > last) lastOutbound.set(row.threadKey, row.sentAt);
      }
      for (const row of rows) {
        if (row.direction !== "inbound") continue;
        const reply = lastOutbound.get(row.threadKey);
        row.answered = reply !== undefined && reply > row.sentAt;
      }

      await insert(runner, Email, rows);
      return rows.length;
    });

    // Teams messages ----------------------------------------------------------
    await step("teams_messages", async () => {
      type RawMessage = {
        id: string;
        canal: string;
        date: string;
        auteur: string;
        texte: string;
        reponse_a: string;
      };
      const raw = readJsonl<RawMessage>("messagerie/teams.jsonl");
      const rows = raw.map((m) => ({
        id: newId(),
        reference: m.id,
        channel: m.canal,
        sentAt: timestamp(m.date),
        authorId: employeeIds.get(m.auteur) ?? null,
        text: m.texte,
      }));
      await insert(runner, TeamsMessage, rows);
      const ids = refMap(rows);
      const pairs: [string, string][] = [];
      for (const m of raw) {
        if (!m.reponse_a) continue;
        const target = ids.get(m.reponse_a);
        if (target) pairs.push([ids.get(m.id) as string, target]);
        else warn("teams_reply_unresolved");
      }
      await link(runner, "teams_messages", "reply_to_id", pairs);
      return rows.length;
    });

    // Documents (memos + interviews, French originals and English copies) -----
    await step("documents", async () => {
      const sources = [
        { dir: "documents", kind: "memo", language: "fr" },
        { dir: "entretiens", kind: "interview", language: "fr" },
        { dir: "context-en/documents", kind: "memo", language: "en" },
        { dir: "context-en/entretiens", kind: "interview", language: "en" },
      ];
      const rows = sources.flatMap(({ dir, kind, language }) =>
        readdirSync(join(dataDir, dir))
          .filter((file) => file.endsWith(".md"))
          .map((file) => {
            const content = readFileSync(join(dataDir, dir, file), "utf8");
            const slug = basename(file, ".md");
            return {
              slug,
              kind,
              language,
              title: content.match(/^#\s+(.+)$/m)?.[1].trim() ?? slug,
              content,
            };
          }),
      );
      await insert(runner, Document, rows);
      return rows.length;
    });

    await runner.commitTransaction();
    console.log("\nDone.");
    if (Object.keys(stats).length) {
      console.log("Data quality notes (kept as null / skipped):");
      for (const [key, value] of Object.entries(stats)) console.log(`  ${key}: ${value}`);
    }
  } catch (error) {
    await runner.rollbackTransaction();
    throw error;
  } finally {
    await runner.release();
    await AppDataSource.destroy();
  }
};

await run();
