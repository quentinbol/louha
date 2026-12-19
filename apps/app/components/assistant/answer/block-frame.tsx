import { cn } from "cn";
import type { ReactNode } from "react";

interface BlockFrameProps {
  title: ReactNode;
  note?: ReactNode;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** The card every rich block of an answer sits in. */
export function BlockFrame({ title, note, actions, className, children }: BlockFrameProps) {
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border bg-card text-foreground shadow-sm">
      <header className="flex items-start justify-between gap-3 px-4 pt-3.5">
        <div className="min-w-0">
          <h4 className="text-sm leading-snug font-semibold tracking-[-0.01em]">{title}</h4>
          {note && <p className="mt-0.5 text-xs text-muted-foreground">{note}</p>}
        </div>
        {actions && (
          <div className="-mt-1 -mr-1.5 flex shrink-0 items-center gap-0.5">{actions}</div>
        )}
      </header>
      <div className={cn("px-4 pt-3 pb-4", className)}>{children}</div>
    </section>
  );
}

interface IconActionProps {
  label: string;
  pressed?: boolean;
  onClick: () => void;
  children: ReactNode;
}

export function IconAction({ label, pressed, onClick, children }: IconActionProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      onClick={onClick}
      className="grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-pressed:bg-accent aria-pressed:text-accent-foreground [&_svg]:size-3.5"
    >
      {children}
    </button>
  );
}

/** A block that could not be read (often an answer cut short): say so, and keep its source. */
export function UnreadableBlock({ source }: { source: string }) {
  return (
    <details className="rounded-xl border border-dashed bg-card px-4 py-3 text-xs text-muted-foreground">
      <summary className="cursor-pointer">
        Ce bloc n'a pas pu être affiché. Voir son contenu.
      </summary>
      <pre className="mt-2 overflow-x-auto font-mono leading-relaxed">{source}</pre>
    </details>
  );
}
