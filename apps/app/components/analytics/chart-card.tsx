import { cn } from "cn";
import { ErrorState } from "@/components/common/feedback";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export interface LegendItem {
  label: string;
  color: string;
}

/** The chart's numbers for screen readers: the same data as the marks, as a table. */
export interface ChartTable {
  columns: string[];
  rows: (string | number)[][];
}

interface ChartCardProps {
  title: string;
  description?: React.ReactNode;
  /** The figure to read first, top right: { value: "223", caption: "contrats perdus" }. */
  figure?: { value: string; caption: string };
  legend?: LegendItem[];
  table: ChartTable;
  loading: boolean;
  failed: boolean;
  onRetry?: () => void;
  footnote?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/** One chart: title, key figure and legend on top, then the plot. Same layout for every chart. */
export function ChartCard({
  title,
  description,
  figure,
  legend,
  table,
  loading,
  failed,
  onRetry,
  footnote,
  className,
  children,
}: ChartCardProps) {
  const ready = !loading && !failed;
  return (
    <Card className={cn("@container/chart min-w-0 gap-5 px-6", className)}>
      {/* Narrow card: the key figure goes under the title instead of squeezing it. */}
      <header className="flex flex-col gap-3 @md/chart:flex-row @md/chart:items-start @md/chart:justify-between @md/chart:gap-6">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="text-sm font-semibold">{title}</h2>
          {description && (
            <p className="text-[13px] leading-snug text-muted-foreground">{description}</p>
          )}
        </div>
        {figure && ready && (
          <div className="flex shrink-0 flex-col @md/chart:items-end">
            <span className="text-2xl leading-none font-semibold tracking-[-0.02em] tabular-nums">
              {figure.value}
            </span>
            <span className="mt-1 text-xs text-muted-foreground">{figure.caption}</span>
          </div>
        )}
      </header>
      {legend && ready && (
        <ul className="-mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {legend.map((item) => (
            <li key={item.label} className="flex items-center gap-1.5">
              <span
                aria-hidden
                className="size-2 rounded-full"
                style={{ background: item.color }}
              />
              {item.label}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-auto min-w-0">
        {failed ? (
          <ErrorState onRetry={onRetry} />
        ) : loading ? (
          <Skeleton className="h-56 w-full" />
        ) : (
          <>
            <div aria-hidden>{children}</div>
            {/* On the wrapper: a table ignores height and overflow, so sr-only on it
                still adds its full height to the page scroll. */}
            <div className="sr-only">
              <table>
                <caption>{title}</caption>
                <thead>
                  <tr>
                    {table.columns.map((column) => (
                      <th key={column} scope="col">
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((row) => (
                    <tr key={String(row[0])}>
                      {row.map((cell, i) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: cells are positional
                        <td key={i}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
      {footnote && ready && <p className="text-xs text-muted-foreground">{footnote}</p>}
    </Card>
  );
}
