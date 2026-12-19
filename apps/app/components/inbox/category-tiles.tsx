import { cn } from "cn";
import { ToneDot } from "@/components/common/tone-dot";
import { Skeleton } from "@/components/ui/skeleton";
import { INBOX_CATEGORIES, type InboxCategory } from "@/lib/api/inbox";
import type { Tone } from "@/lib/domain/tone";
import { CATEGORY } from "./inbox-labels";

interface CategoryTilesProps {
  value: InboxCategory | null;
  counts: Record<InboxCategory, number> | undefined;
  onChange: (value: InboxCategory | null) => void;
}

/** "Tous" then one tile per category, with the number of unanswered messages. */
export function CategoryTiles({ value, counts, onChange }: CategoryTilesProps) {
  const total = counts && INBOX_CATEGORIES.reduce((sum, c) => sum + counts[c], 0);
  const tiles: { key: InboxCategory | null; label: string; tone: Tone; count?: number }[] = [
    { key: null, label: "Tous", tone: "neutral", count: total },
    ...INBOX_CATEGORIES.map((c) => ({ key: c, ...CATEGORY[c], count: counts?.[c] })),
  ];

  return (
    <fieldset className="grid min-w-0 grid-cols-2 gap-3 @3xl:grid-cols-4">
      <legend className="sr-only">Filtrer par catégorie</legend>
      {tiles.map(({ key, label, tone, count }) => {
        const active = value === key;
        return (
          <button
            key={key ?? "tous"}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(key)}
            className={cn(
              "rounded-xl border bg-card p-4 text-left shadow-xs transition-[border-color,box-shadow] hover:border-primary/40 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
              active && "border-primary ring-[3px] ring-primary/15",
            )}
          >
            <span className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <ToneDot tone={tone} />
              {label}
            </span>
            {count === undefined ? (
              <Skeleton className="mt-2 h-8 w-14" />
            ) : (
              <span className="mt-2 block text-2xl font-semibold tracking-tight tabular-nums">
                {count.toLocaleString("fr-FR")}
              </span>
            )}
          </button>
        );
      })}
    </fieldset>
  );
}
