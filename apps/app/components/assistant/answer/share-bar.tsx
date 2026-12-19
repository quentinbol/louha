import { type Chart, formatValue } from "./blocks";
import { seriesColor } from "./chart-colors";

/** Below this share, the percentage does not fit in its part: the legend has it anyway. */
const MIN_LABELLED = 0.15;
/** The fourth colour is a yellow: white is not readable on it. */
const DARK_LABEL = 3;

/** Parts of one whole: a segmented bar, and each part named with its amount. */
export function ShareBar({ chart }: { chart: Chart }) {
  const total = chart.rows.reduce((sum, row) => sum + (row.values[0] ?? 0), 0);
  const parts = chart.rows.map((row, i) => {
    const value = row.values[0] ?? 0;
    return {
      label: row.label,
      value: formatValue(value, chart.unit),
      share: value / total,
      percent: `${Math.round((value / total) * 100)}\u00a0%`,
      color: seriesColor(i),
      ink: i === DARK_LABEL ? "text-foreground" : "text-white",
    };
  });

  return (
    <div className="flex flex-col gap-3.5">
      <div aria-hidden className="flex h-7 gap-0.5">
        {parts
          .filter((part) => part.share > 0)
          .map((part) => (
            <div
              key={part.label}
              title={`${part.label} : ${part.value} (${part.percent})`}
              className={`flex min-w-1 items-center rounded-sm px-2 text-xs font-medium transition-opacity hover:opacity-85 ${part.share < MIN_LABELLED ? "px-0" : ""} ${part.ink}`}
              style={{ flex: `${part.share} 1 0`, background: part.color }}
            >
              {part.share >= MIN_LABELLED && part.percent}
            </div>
          ))}
      </div>
      <ul className="grid gap-x-8 gap-y-1.5 text-[13px] @lg:grid-cols-2">
        {parts.map((part) => (
          <li key={part.label} className="flex items-center gap-2">
            <i
              aria-hidden
              className="size-2.5 shrink-0 rounded-[3px]"
              style={{ background: part.color }}
            />
            <span className="min-w-0 flex-1 truncate" title={part.label}>
              {part.label}
            </span>
            <span className="font-medium tabular-nums">{part.value}</span>
            <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
              {part.percent}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
