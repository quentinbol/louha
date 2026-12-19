import { cn } from "cn";
import type { LucideIcon } from "lucide-react";

const TONE = {
  warning: { cell: "bg-warning-soft", text: "text-warning" },
  danger: { cell: "bg-danger-soft", text: "text-danger" },
};

interface FactProps {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  tone?: keyof typeof TONE;
}

/** One key figure of the contract band: label, value, and a short hint underneath. */
export function Fact({ icon: Icon, label, value, hint, tone }: FactProps) {
  const colors = tone && TONE[tone];
  return (
    <div className={cn("flex min-w-0 flex-col gap-1 bg-card px-4 py-4 sm:px-5", colors?.cell)}>
      <span
        className={cn(
          "flex items-center gap-1.5 text-xs font-medium text-muted-foreground",
          colors?.text,
        )}
      >
        <Icon className="size-3.5 shrink-0" />
        {label}
      </span>
      <span className="truncate text-lg font-semibold tracking-tight tabular-nums">{value}</span>
      {hint && (
        <span
          className={cn(
            "truncate text-xs text-muted-foreground",
            colors && "font-medium",
            colors?.text,
          )}
        >
          {hint}
        </span>
      )}
    </div>
  );
}
