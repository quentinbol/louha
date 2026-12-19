"use client";

import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  LabelList,
  Line,
  ResponsiveContainer,
  Tooltip,
  type TooltipContentProps,
  XAxis,
  YAxis,
} from "recharts";
import { type Chart, formatLabel, formatTick, formatValue } from "./blocks";
import { seriesColor } from "./chart-colors";

const PLOT_HEIGHT = 240;
const BAR_SIZE = 18;
const MAX_LABEL_CHARS = 24;
const TICK = { fontSize: 11, fill: "var(--muted-foreground)" };

const shorten = (label: string) =>
  label.length > MAX_LABEL_CHARS ? `${label.slice(0, MAX_LABEL_CHARS - 1).trimEnd()}…` : label;

/** Series are keyed by position: their names are free text. */
const keyOf = (index: number) => `s${index}`;

const toData = ({ rows, highlight }: Chart) =>
  rows.map((row) => ({
    label: row.label,
    ...Object.fromEntries(row.values.map((value, i) => [keyOf(i), value])),
    ...(highlight && { fillOpacity: row.label === highlight ? 1 : 0.35 }),
  }));

function ChartTooltip({
  active,
  payload,
  label,
  chart,
}: Pick<TooltipContentProps, "active" | "payload" | "label"> & { chart: Chart }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="mb-1 text-muted-foreground">{label}</p>
      {chart.series.map((name, i) => {
        const item = payload.find((entry) => entry.dataKey === keyOf(i));
        if (!item) return null;
        return (
          <p key={name} className="flex items-center gap-2">
            <i
              aria-hidden
              className="h-0.5 w-3 rounded-full"
              style={{ background: seriesColor(i) }}
            />
            <b className="font-semibold tabular-nums">
              {formatValue((item.value as number | null) ?? null, chart.unit)}
            </b>
            <span className="text-muted-foreground">{name}</span>
          </p>
        );
      })}
    </div>
  );
}

interface IsolatedDotProps {
  chart: Chart;
  series: number;
  /** Given by the chart for each point. */
  cx?: number;
  cy?: number;
  index?: number;
}

/** A value with no neighbour has no line to show it: draw it as a dot. */
function IsolatedDot({ chart, series, cx, cy, index = 0 }: IsolatedDotProps) {
  const at = (row: number) => chart.rows[row]?.values[series] ?? null;
  if (at(index) === null || at(index - 1) !== null || at(index + 1) !== null) return null;
  return <circle cx={cx} cy={cy} r={4} fill={seriesColor(series)} />;
}

const marks = (chart: Chart) =>
  chart.series.map((name, i) => {
    const color = seriesColor(i);
    const shared = { key: name, dataKey: keyOf(i), name };
    if (chart.type === "line" || chart.type === "area") {
      const curve = {
        ...shared,
        type: "linear" as const,
        stroke: color,
        strokeWidth: 2,
        dot: <IsolatedDot chart={chart} series={i} />,
        activeDot: { r: 4.5, fill: color, stroke: "var(--card)", strokeWidth: 2 },
      };
      const { key, ...props } = curve;
      return chart.type === "line" ? (
        <Line key={key} {...props} strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <Area key={key} {...props} fill={color} fillOpacity={0.1} />
      );
    }
    const horizontal = chart.type === "bar";
    const stacked = chart.type === "stacked";
    const { key, ...props } = shared;
    return (
      <Bar
        key={key}
        {...props}
        fill={color}
        maxBarSize={BAR_SIZE}
        radius={stacked ? 0 : horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]}
        stackId={stacked ? "total" : undefined}
        // The line in the card's colour is the gap between stacked parts.
        stroke={stacked ? "var(--card)" : undefined}
        strokeWidth={stacked ? 2 : undefined}
      >
        {horizontal && (
          <LabelList
            dataKey={keyOf(i)}
            position="right"
            offset={8}
            fontSize={11}
            fontWeight={500}
            fill="var(--foreground)"
            formatter={(value) =>
              typeof value === "number" ? formatLabel(value, chart.unit) : null
            }
          />
        )}
      </Bar>
    );
  });

/** Bars, columns, lines and areas on one value axis. Arrow keys move the tooltip. */
export function ChartPlot({ chart }: { chart: Chart }) {
  const data = toData(chart);
  const tick = (value: number) => formatTick(value, chart.unit);
  const horizontal = chart.type === "bar";
  const curve = chart.type === "line" || chart.type === "area";

  const Plot = curve ? ComposedChart : BarChart; // only BarChart shades the hovered band

  const widestLabel = Math.max(...chart.rows.map((row) => shorten(row.label).length));
  const widestValue = Math.max(
    ...chart.rows.flatMap((row) => row.values.map((v) => formatLabel(v ?? 0, chart.unit).length)),
  );
  const height = horizontal
    ? chart.rows.length * (chart.series.length * (BAR_SIZE + 2) + 14)
    : PLOT_HEIGHT;

  return (
    <div
      role="img"
      aria-label={`Graphique : ${chart.title}. Les chiffres sont disponibles en tableau.`}
      className="text-xs"
    >
      <ResponsiveContainer width="100%" height={height} minWidth={0}>
        <Plot
          data={data}
          layout={horizontal ? "vertical" : "horizontal"}
          barGap={2}
          margin={{
            top: horizontal ? 0 : 8,
            right: horizontal ? widestValue * 6.5 + 12 : 12,
            bottom: 0,
            left: 0,
          }}
        >
          {!horizontal && <CartesianGrid vertical={false} stroke="var(--border-subtle)" />}
          {horizontal ? (
            <>
              <XAxis type="number" hide domain={[(min: number) => Math.min(0, min), "dataMax"]} />
              <YAxis
                type="category"
                dataKey="label"
                width={widestLabel * 6.2 + 14}
                tickFormatter={shorten}
                tick={TICK}
                tickLine={false}
                axisLine={{ stroke: "var(--border)" }}
                interval={0}
              />
            </>
          ) : (
            <>
              <XAxis
                dataKey="label"
                tickFormatter={shorten}
                tick={TICK}
                tickLine={false}
                tickMargin={8}
                axisLine={{ stroke: "var(--border)" }}
                minTickGap={12}
                interval="preserveStartEnd"
              />
              <YAxis
                tickFormatter={tick}
                tick={TICK}
                tickLine={false}
                axisLine={false}
                width="auto"
                tickCount={5}
              />
            </>
          )}
          <Tooltip
            cursor={
              curve
                ? { stroke: "var(--muted-foreground)", strokeWidth: 1, strokeOpacity: 0.4 }
                : { fill: "var(--muted)", fillOpacity: 0.7, stroke: "none" }
            }
            content={(props) => <ChartTooltip {...props} chart={chart} />}
          />
          {marks(chart)}
        </Plot>
      </ResponsiveContainer>
    </div>
  );
}
