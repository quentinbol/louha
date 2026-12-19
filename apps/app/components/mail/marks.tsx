import { cn } from "cn";
import type { Mark, Segment } from "@/lib/domain/mail-template";

// Literal class names, for Tailwind to find them.
const COLORS = [
  "bg-sky-200/70",
  "bg-amber-200/70",
  "bg-violet-200/70",
  "bg-emerald-200/70",
  "bg-rose-200/70",
  "bg-teal-200/70",
  "bg-orange-200/70",
  "bg-indigo-200/70",
];

/** A contract value in its mark's color: the same color in the email and the contract figures. */
export function Marked({
  mark,
  className,
  children,
}: {
  mark: Mark | undefined;
  className?: string;
  children: React.ReactNode;
}) {
  if (!mark) return children;
  return (
    <span
      className={cn(
        "rounded-[3px] [box-decoration-break:clone]",
        COLORS[(mark.n - 1) % COLORS.length],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Text with its marked values; `hidden` draws only the marks (under a transparent textarea). */
export function MarkedSegments({ segments, hidden }: { segments: Segment[]; hidden?: boolean }) {
  return segments.map((segment, i) =>
    segment.mark ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: segments are positional and never reordered
      <Marked key={i} mark={segment.mark}>
        <span className={cn(hidden && "text-transparent")}>{segment.text}</span>
      </Marked>
    ) : (
      segment.text
    ),
  );
}
