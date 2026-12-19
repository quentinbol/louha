import { cn } from "cn";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MailTemplate } from "@/lib/api/mail-templates";
import { formatDate } from "@/lib/format";

interface TemplateListProps {
  templates: MailTemplate[];
  selectedId: string | undefined;
  onSelect: (id: string) => void;
  onCreate: () => void;
}

export function TemplateList({ templates, selectedId, onSelect, onCreate }: TemplateListProps) {
  return (
    <nav aria-label="Modèles" className="flex flex-col gap-2">
      <Button onClick={onCreate} className="w-full">
        <Plus />
        Nouveau modèle
      </Button>
      <ul className="flex flex-col gap-1.5">
        {selectedId === "new" && (
          <li className="rounded-lg border border-primary bg-card px-3 py-2.5 text-sm font-medium shadow-xs ring-[3px] ring-primary/15">
            Nouveau modèle
            <span className="block text-xs font-normal text-muted-foreground">
              Pas encore enregistré
            </span>
          </li>
        )}
        {templates.map((template) => (
          <li key={template.id}>
            <button
              type="button"
              aria-current={template.id === selectedId}
              onClick={() => onSelect(template.id)}
              className={cn(
                "w-full rounded-lg border bg-card px-3 py-2.5 text-left shadow-xs transition-colors hover:border-primary/40",
                template.id === selectedId && "border-primary ring-[3px] ring-primary/15",
              )}
            >
              <span className="block truncate text-sm font-medium">{template.name}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {template.subject || "Sans objet"}
              </span>
              <span className="mt-1 block text-[11px] text-muted-foreground">
                Modifié le {formatDate(template.updatedAt.slice(0, 10))}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
