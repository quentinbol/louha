"use client";

import { ChartColumn, Download, Table2 } from "lucide-react";
import { useState } from "react";
import { BlockFrame, IconAction } from "./block-frame";
import { type Chart, chartTable, formatValue, toCsv } from "./blocks";
import { seriesColor } from "./chart-colors";
import { ChartPlot } from "./chart-plot";
import { ShareBar } from "./share-bar";

function Legend({ series }: { series: string[] }) {
  return (
    <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {series.map((name, i) => (
        <li key={name} className="flex items-center gap-1.5">
          <i
            aria-hidden
            className="size-2.5 rounded-[3px]"
            style={{ background: seriesColor(i) }}
          />
          {name}
        </li>
      ))}
    </ul>
  );
}

/** The same figures as the chart, for those who cannot or would rather not read it. */
function ChartTable({ chart }: { chart: Chart }) {
  return (
    <div className="max-h-80 overflow-auto">
      <table className="w-full text-[13px]">
        <thead>
          <tr className="border-b text-xs text-muted-foreground">
            <td />
            {chart.series.map((name) => (
              <th key={name} scope="col" className="py-1.5 pl-4 text-right font-medium">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {chart.rows.map((row) => (
            <tr key={row.label} className="border-b border-border-subtle last:border-0">
              <th scope="row" className="py-1.5 text-left font-normal">
                {row.label}
              </th>
              {row.values.map((value, i) => (
                <td
                  key={chart.series[i]}
                  className="py-1.5 pl-4 text-right whitespace-nowrap tabular-nums"
                >
                  {formatValue(value, chart.unit)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const download = (chart: Chart) => {
  // The byte order mark tells Excel the file is UTF-8.
  const file = new Blob(["\ufeff", toCsv(chartTable(chart))], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${chart.title.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase()}.csv`;
  link.click();
  URL.revokeObjectURL(url);
};

export function ChartBlock({ chart }: { chart: Chart }) {
  const [asTable, setAsTable] = useState(false);

  return (
    <BlockFrame
      title={chart.title}
      note={chart.note}
      actions={
        <>
          <IconAction
            label={asTable ? "Voir le graphique" : "Voir les chiffres en tableau"}
            onClick={() => setAsTable(!asTable)}
          >
            {asTable ? <ChartColumn /> : <Table2 />}
          </IconAction>
          <IconAction label="Télécharger en CSV" onClick={() => download(chart)}>
            <Download />
          </IconAction>
        </>
      }
    >
      {asTable ? (
        <ChartTable chart={chart} />
      ) : chart.type === "share" ? (
        <ShareBar chart={chart} />
      ) : (
        <>
          {chart.series.length > 1 && <Legend series={chart.series} />}
          <ChartPlot chart={chart} />
        </>
      )}
    </BlockFrame>
  );
}
