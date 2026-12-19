import { CopyButton } from "../copy-button";
import { UnreadableBlock } from "./block-frame";
import { parseChart, parseContracts, parseEmail, parseKpis, parseTimeline } from "./blocks";
import { ChartBlock } from "./chart-block";
import { ContractCards } from "./contract-cards";
import { EmailDraftBlock } from "./email-draft";
import { KpiTiles } from "./kpi-tiles";
import { Timeline } from "./timeline";

/** Draws a typed block, or returns null when its content is not usable. */
const BLOCKS: Record<string, (source: string) => React.ReactNode> = {
  chart: (source) => {
    const chart = parseChart(source);
    return chart && <ChartBlock chart={chart} />;
  },
  kpis: (source) => {
    const kpis = parseKpis(source);
    return kpis && <KpiTiles kpis={kpis} />;
  },
  timeline: (source) => {
    const events = parseTimeline(source);
    return events && <Timeline events={events} />;
  },
  email: (source) => {
    const email = parseEmail(source);
    return email && <EmailDraftBlock email={email} />;
  },
  contrats: (source) => {
    const references = parseContracts(source);
    return references && <ContractCards references={references} />;
  },
};

/** A fenced block: one of Louha's (chart, kpis…), or plain code. */
export function CodeBlock({ language, source }: { language: string; source: string }) {
  if (Object.hasOwn(BLOCKS, language))
    return BLOCKS[language](source) ?? <UnreadableBlock source={source} />;

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="flex items-center justify-between border-b bg-subtle px-3.5 py-1.5 text-xs text-muted-foreground">
        <span className="font-mono">{language || "texte"}</span>
        <CopyButton text={source} />
      </div>
      <pre className="overflow-x-auto px-3.5 py-3 font-mono text-xs leading-relaxed text-foreground">
        {source}
      </pre>
    </div>
  );
}
