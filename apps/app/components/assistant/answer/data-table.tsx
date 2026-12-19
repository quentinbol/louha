"use client";

import { Check, Copy } from "lucide-react";
import { type ComponentProps, useRef, useState } from "react";
import { Table } from "@/components/ui/table";
import { IconAction } from "./block-frame";

/** A Markdown table, scrollable sideways, that pastes as cells in a spreadsheet. */
export function DataTable({ children }: Pick<ComponentProps<"table">, "children">) {
  const frame = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    const rows = [...(frame.current?.querySelectorAll("tr") ?? [])];
    const cells = rows.map((row) =>
      [...row.cells].map((cell) => cell.textContent.trim()).join("\t"),
    );
    await navigator.clipboard.writeText(cells.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      ref={frame}
      className="group/table relative overflow-hidden rounded-xl border bg-card text-foreground shadow-sm"
    >
      <Table className="text-[13px]">{children}</Table>
      <div className="absolute top-1 right-1 rounded-md bg-subtle opacity-0 transition-opacity group-focus-within/table:opacity-100 group-hover/table:opacity-100">
        <IconAction label={copied ? "Copié" : "Copier le tableau"} onClick={copy}>
          {copied ? <Check /> : <Copy />}
        </IconAction>
      </div>
    </div>
  );
}
