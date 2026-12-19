import { cn } from "cn";
import { Textarea } from "@/components/ui/textarea";
import { type Mark, segments } from "@/lib/domain/mail-template";
import { MarkedSegments } from "./marks";

type MarkedTextareaProps = React.ComponentProps<typeof Textarea> & { value: string; marks: Mark[] };

// Same box, font and wrapping for the textarea and the marks drawn under it.
const TEXT =
  "px-3 py-2 text-base leading-relaxed whitespace-pre-wrap [overflow-wrap:break-word] md:text-sm";

/** A textarea whose contract values are marked: the marks sit under its transparent background. */
export function MarkedTextarea({ value, marks, className, ...props }: MarkedTextareaProps) {
  return (
    <div className="relative">
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 rounded-md border border-transparent",
          TEXT,
        )}
      >
        <MarkedSegments segments={segments(value, marks)} hidden />
      </div>
      <Textarea value={value} className={cn("relative", TEXT, className)} {...props} />
    </div>
  );
}
