import type { MailVariable } from "@/lib/api/mail-templates";

interface VariableChipsProps {
  variables: MailVariable[] | undefined;
  onInsert: (name: string) => void;
}

/** One chip per variable: a click inserts `{{ variable }}` where the cursor was. */
export function VariableChips({ variables, onInsert }: VariableChipsProps) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-muted-foreground">
        Variables, remplies avec les chiffres du contrat : cliquez pour insérer.
      </p>
      <div className="flex flex-wrap gap-1.5">
        {variables?.map(({ name, label, example }) => (
          <button
            key={name}
            type="button"
            title={`${label} (ex. : ${example})`}
            aria-label={label}
            // Keep the focus (and the cursor) in the field being edited.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onInsert(name)}
            className="rounded-md border bg-subtle px-2 py-0.5 font-mono text-[11px] text-foreground/80 transition-colors hover:border-primary/40 hover:text-primary"
          >
            {`{{ ${name} }}`}
          </button>
        ))}
      </div>
    </div>
  );
}
