import { cn } from "cn";
import type { Tone } from "@/lib/domain/tone";

const TONE_BG: Record<Tone, string> = {
  neutral: "bg-muted-foreground/50",
  info: "bg-info",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

export const TONE_TEXT: Record<Tone, string> = {
  neutral: "text-muted-foreground",
  info: "text-info",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
};

export function ToneDot({ tone, className }: { tone: Tone; className?: string }) {
  return (
    <span aria-hidden className={cn("size-2 shrink-0 rounded-full", TONE_BG[tone], className)} />
  );
}
