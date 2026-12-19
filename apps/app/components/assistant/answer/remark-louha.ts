/** The parts of a Markdown tree used here (mdast). */
interface Node {
  type: string;
  value?: string;
  url?: string;
  children?: Node[];
  align?: (string | null)[];
  data?: { hProperties?: Record<string, string> };
}

const REFERENCE = /\b(CT-(?:IDF|LY)-\d{4}|CLI-\d{5}|411LY\d{4})\b/g;
const NUMERIC = /^[-+−]?\d[\d\s.,]*(?:€|%|j|jours?|ans?)?$/;
const CALLOUT = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*\n?/i;

const pageOf = (reference: string) =>
  reference.startsWith("CT-") ? `/echeances?contrat=${reference}` : `/clients/${reference}`;

const referenceLink = (reference: string): Node => ({
  type: "link",
  url: pageOf(reference),
  data: { hProperties: { dataReference: reference } },
  children: [{ type: "text", value: reference }],
});

/** "Voir CT-LY-1266" → "Voir " + a link to the contract. */
const linkReferences = (node: Node): Node[] => {
  const parts = (node.value ?? "").split(REFERENCE); // odd parts are the references
  if (parts.length === 1) return [node];
  if (node.type === "inlineCode" && (parts.length !== 3 || parts[0] || parts[2])) return [node];
  return parts.flatMap((part, i) =>
    i % 2 ? [referenceLink(part)] : part ? [{ type: "text", value: part }] : [],
  );
};

const textOf = (node: Node): string => node.value ?? (node.children ?? []).map(textOf).join("");

/** Columns of figures line up on the right, even when Claude did not ask for it. */
const alignFigures = (table: Node) => {
  const [head, ...body] = table.children ?? [];
  table.align = (head?.children ?? []).map((_, column) => {
    const cells = body.map((row) => textOf(row.children?.[column] ?? { type: "" }).trim());
    const filled = cells.filter((cell) => cell && cell !== "—" && cell !== "-");
    const figures = filled.length > 0 && filled.every((cell) => NUMERIC.test(cell));
    return figures ? "right" : (table.align?.[column] ?? null);
  });
};

/** GitHub-style alerts: a quote that starts with [!WARNING]. */
const markCallout = (quote: Node) => {
  const first = quote.children?.[0]?.children?.[0];
  const marker = first?.type === "text" ? CALLOUT.exec(first.value ?? "") : null;
  if (!first || !marker) return;
  first.value = first.value?.slice(marker[0].length);
  quote.data = { hProperties: { dataCallout: marker[1].toLowerCase() } };
};

const visit = (node: Node) => {
  if (node.type === "table") alignFigures(node);
  if (node.type === "blockquote") markCallout(node);
  if (!node.children || node.type === "link" || node.type === "linkReference") return;
  node.children = node.children.flatMap((child) => {
    if (child.type === "text" || child.type === "inlineCode") return linkReferences(child);
    visit(child);
    return [child];
  });
};

/** Louha's additions to Markdown: links on references, figures on the right, callouts. */
export const remarkLouha = () => (tree: unknown) => visit(tree as Node);
