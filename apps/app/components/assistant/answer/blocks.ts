/**
 * The typed blocks Claude can put in an answer, as fenced code (```chart, ```kpis…). The API
 * describes the same formats to Claude in apps/api/src/modules/ai/chat.prompt.ts: change both.
 * Each parser returns null when the block is not usable, never a half-valid value.
 */
export const CHART_TYPES = ["bar", "column", "stacked", "line", "area", "share"] as const;
export type ChartType = (typeof CHART_TYPES)[number];

export interface Chart {
  type: ChartType;
  title: string;
  note?: string;
  /** "€", "%" or a word such as "contrats". */
  unit: string;
  series: string[];
  rows: { label: string; values: (number | null)[] }[];
  /** Label of the one row the answer is about: the others step back. */
  highlight?: string;
}

export type BlockTone = "neutral" | "success" | "warning" | "danger";

export interface Kpi {
  label: string;
  value: string;
  hint?: string;
  tone: BlockTone;
}

export interface TimelineEvent {
  date: string;
  title: string;
  detail?: string;
  tone: BlockTone;
}

export interface EmailDraft {
  to: string[];
  cc: string[];
  subject: string;
  body: string;
  /** Reference of the contract it is about. */
  contract?: string;
  /** Id of the email it answers. */
  replyToEmailId?: string;
  /** Asked for by the user: Paris time, "2026-12-21T09:00". */
  sendAt?: string;
}

/** One colour per series: past six they can no longer be told apart. */
const MAX_SERIES = 6;
const MAX_ROWS = 60;
const MAX_KPIS = 4;
const MAX_CONTRACTS = 6;
const MAX_FOLLOW_UPS = 3;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const toText = (value: unknown) => {
  if (typeof value === "number") return String(value);
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
};

const toTone = (value: unknown): BlockTone =>
  value === "success" || value === "warning" || value === "danger" ? value : "neutral";

const parseJson = (source: string): unknown => {
  try {
    return JSON.parse(source);
  } catch {
    return null;
  }
};

/** Every item of a JSON list, or null as soon as one is wrong: nothing is dropped silently. */
const parseList = <T>(source: string, read: (item: unknown) => T | null): T[] | null => {
  const list = parseJson(source);
  if (!Array.isArray(list) || !list.length) return null;
  const items = list.map(read);
  return items.every((item) => item !== null) ? (items as T[]) : null;
};

const toRow = (row: unknown, width: number): Chart["rows"][number] | null => {
  if (!Array.isArray(row) || row.length !== width + 1) return null;
  const [first, ...values] = row;
  const label = toText(first);
  const valid = values.every((v) => v === null || (typeof v === "number" && Number.isFinite(v)));
  return label && valid ? { label, values } : null;
};

export function parseChart(source: string): Chart | null {
  const raw = parseJson(source);
  if (!isRecord(raw) || !Array.isArray(raw.series) || !Array.isArray(raw.data)) return null;

  const type = CHART_TYPES.find((name) => name === raw.type);
  const title = toText(raw.title);
  const series = raw.series.map(toText);
  if (!type || !title || !series.length || series.length > MAX_SERIES) return null;
  if (!series.every((name) => name !== undefined)) return null;
  if (!raw.data.length || raw.data.length > MAX_ROWS) return null;

  const rows = raw.data.map((row) => toRow(row, series.length));
  if (!rows.every((row) => row !== null)) return null;

  const values = rows.flatMap((row) => row.values);
  if (values.every((value) => value === null)) return null;
  if (type === "share") {
    // Parts of one whole: a single series of positive amounts, one colour per part.
    const total = values.reduce<number>((sum, value) => sum + (value ?? 0), 0);
    if (series.length !== 1 || rows.length > MAX_SERIES || total <= 0) return null;
    if (values.some((value) => (value ?? 0) < 0)) return null;
  }

  const highlight = toText(raw.highlight);
  return {
    type,
    title,
    note: toText(raw.note),
    unit: toText(raw.unit) ?? "",
    series,
    rows,
    highlight: rows.some((row) => row.label === highlight) ? highlight : undefined,
  };
}

export const parseKpis = (source: string) => {
  const kpis = parseList<Kpi>(source, (item) => {
    if (!isRecord(item)) return null;
    const label = toText(item.label);
    const value = toText(item.value);
    return label && value
      ? { label, value, hint: toText(item.hint), tone: toTone(item.tone) }
      : null;
  });
  return kpis && kpis.length <= MAX_KPIS ? kpis : null;
};

export const parseTimeline = (source: string) =>
  parseList<TimelineEvent>(source, (item) => {
    if (!isRecord(item)) return null;
    const date = toText(item.date);
    const title = toText(item.title);
    return date && title
      ? { date, title, detail: toText(item.detail), tone: toTone(item.tone) }
      : null;
  });

const EMAIL_HEADER = /^(à|cc|objet|contrat|réponse à|envoi)\s*:\s*(.*)$/i;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const SEND_AT = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})$/;

const toAddresses = (text = "") => [...new Set(text.split(/[\s,;]+/).filter(Boolean))];

/**
 * "À: …", "Objet: …" and the other header lines, a blank line, then the body. Only the subject and
 * the body are needed: the user fills in the rest.
 */
export function parseEmail(source: string): EmailDraft | null {
  const lines = source.trim().split("\n");
  const headers: Record<string, string | undefined> = {};
  let start = 0;
  for (const line of lines) {
    const header = EMAIL_HEADER.exec(line.trim().normalize("NFC"));
    if (!header) break;
    headers[header[1].toLowerCase()] = header[2].trim();
    start += 1;
  }
  const body = lines.slice(start).join("\n").trim();
  if (!headers.objet || !body) return null;
  const contract = headers.contrat;
  const replyTo = headers["réponse à"];
  const sendAt = SEND_AT.exec(headers.envoi ?? "");
  return {
    to: toAddresses(headers.à),
    cc: toAddresses(headers.cc),
    subject: headers.objet,
    body,
    contract: contract && CONTRACT.test(contract) ? contract : undefined,
    replyToEmailId: replyTo && UUID.test(replyTo) ? replyTo : undefined,
    sendAt: sendAt ? `${sendAt[1]}T${sendAt[2]}` : undefined,
  };
}

const CONTRACT = /^CT-(?:IDF|LY)-\d{4}$/;

/** One contract reference per line. The app loads the figures itself. */
export function parseContracts(source: string): string[] | null {
  const references = [...new Set(source.split(/[\s,]+/).filter(Boolean))];
  const valid = references.length > 0 && references.every((ref) => CONTRACT.test(ref));
  return valid && references.length <= MAX_CONTRACTS ? references : null;
}

const FOLLOW_UPS = /^```suites[ \t]*\n([\s\S]*?)^```[ \t]*$/m;

/** Takes the follow-up questions out of the answer: they show as buttons under it. */
export function splitFollowUps(markdown: string): { text: string; followUps: string[] } {
  const block = FOLLOW_UPS.exec(markdown);
  if (!block) return { text: markdown, followUps: [] };
  const followUps = block[1]
    .split("\n")
    .map((line) => line.replace(/^\s*[-*•]\s+/, "").trim())
    .filter(Boolean);
  return {
    text: markdown.replace(block[0], "").trim(),
    followUps: followUps.slice(0, MAX_FOLLOW_UPS),
  };
}

const number = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const compact = new Intl.NumberFormat("fr-FR", { notation: "compact", maximumFractionDigits: 1 });

export const formatValue = (value: number | null, unit: string) =>
  value === null ? "—" : `${number.format(value)}${unit ? `\u00a0${unit}` : ""}`;

/** Axis ticks: short, with the unit only when it is a symbol. */
export const formatTick = (value: number, unit: string) => {
  const text = Math.abs(value) >= 10_000 ? compact.format(value) : number.format(value);
  return unit === "€" || unit === "%" ? `${text}\u00a0${unit}` : text;
};

/** Exact value beside its bar: a unit in words is already in the title. */
export const formatLabel = (value: number, unit: string) =>
  formatValue(value, unit === "€" || unit === "%" ? unit : "");

/** Header row, then one row per label. */
export const chartTable = ({ series, rows }: Chart): (string | number | null)[][] => [
  ["", ...series],
  ...rows.map((row) => [row.label, ...row.values]),
];

const csvCell = (cell: string | number | null) => {
  if (cell === null) return "";
  if (typeof cell === "number") return String(cell).replace(".", ",");
  // A leading = + - @ would run as a formula in a spreadsheet.
  const safe = /^[=+\-@]/.test(cell) ? `'${cell}` : cell;
  return /[;"\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};

/** CSV as a French Excel opens it: semicolons and decimal commas. */
export const toCsv = (table: (string | number | null)[][]) =>
  table.map((row) => row.map(csvCell).join(";")).join("\r\n");

const BLOCK = /^```(chart|kpis|timeline|email|contrats)[ \t]*\n([\s\S]*?)^```[ \t]*$/gm;

const blockToText = (kind: string, source: string): string | null => {
  if (kind === "chart") {
    const chart = parseChart(source);
    if (!chart) return null;
    const rows = chart.rows.map((row) => {
      const values = row.values.map((value, i) => {
        const text = formatValue(value, chart.unit);
        return chart.series.length > 1 ? `${chart.series[i]} ${text}` : text;
      });
      return `- ${row.label} : ${values.join(", ")}`;
    });
    return [chart.title, ...rows].join("\n");
  }
  if (kind === "kpis") {
    const line = ({ label, value, hint }: Kpi) =>
      `- ${label} : ${value}${hint ? ` (${hint})` : ""}`;
    return parseKpis(source)?.map(line).join("\n") ?? null;
  }
  if (kind === "timeline") {
    const line = ({ date, title, detail }: TimelineEvent) =>
      `- ${date} : ${title}${detail ? `, ${detail}` : ""}`;
    return parseTimeline(source)?.map(line).join("\n") ?? null;
  }
  return source.trim();
};

/** The answer as it can be pasted in an email: blocks become plain lists, no JSON. */
export const toPlainAnswer = (markdown: string) =>
  splitFollowUps(markdown).text.replace(
    BLOCK,
    (whole, kind: string, source: string) => blockToText(kind, source) ?? whole,
  );
