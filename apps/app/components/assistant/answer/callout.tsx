import { cn } from "cn";
import { CircleAlert, Info, Lightbulb, type LucideIcon, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

interface Kind {
  label: string;
  icon: LucideIcon;
  className: string;
}

const NOTE: Kind = {
  label: "À noter",
  icon: Info,
  className: "border-info/20 bg-info-soft [&>svg]:text-info",
};
const KINDS: Record<string, Kind> = {
  note: NOTE,
  important: NOTE,
  tip: {
    label: "Conseil",
    icon: Lightbulb,
    className: "border-success/20 bg-success-soft [&>svg]:text-success",
  },
  warning: {
    label: "Attention",
    icon: TriangleAlert,
    className: "border-warning/25 bg-warning-soft [&>svg]:text-warning",
  },
  caution: {
    label: "Risque",
    icon: CircleAlert,
    className: "border-danger/20 bg-danger-soft [&>svg]:text-danger",
  },
};

/** The one thing not to miss in an answer. */
export function Callout({ kind, children }: { kind: string; children: ReactNode }) {
  const { label, icon: Icon, className } = KINDS[kind] ?? NOTE;
  return (
    <div
      role="note"
      className={cn(
        "flex gap-2.5 rounded-xl border px-3.5 py-3 text-[13px] leading-relaxed",
        className,
      )}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="flex min-w-0 flex-col gap-1.5 text-foreground/85">
        <b className="font-semibold text-foreground">{label}</b>
        {children}
      </div>
    </div>
  );
}
