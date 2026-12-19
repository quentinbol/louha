"use client";

import { useState } from "react";
import { EmptyState, ErrorState } from "@/components/common/feedback";
import { Skeleton } from "@/components/ui/skeleton";
import { useListMailTemplatesQuery } from "@/lib/api/mail-templates";
import { TemplateEditor } from "./template-editor";
import { TemplateList } from "./template-list";

/** "new": a template being written, not saved yet. */
type Selection = string | "new" | undefined;

export function TemplatesView() {
  const { data: templates, isError, refetch } = useListMailTemplatesQuery();
  const [selected, setSelected] = useState<Selection>();

  if (isError) return <ErrorState onRetry={refetch} />;
  if (!templates) return <Skeleton className="h-96 w-full" />;

  const current =
    selected === "new" ? undefined : (templates.find((t) => t.id === selected) ?? templates[0]);
  const editing = selected === "new" || current;

  return (
    <div className="@container">
      <div className="grid items-start gap-6 @2xl:grid-cols-[14rem_minmax(0,1fr)]">
        <TemplateList
          templates={templates}
          selectedId={selected === "new" ? "new" : current?.id}
          onSelect={setSelected}
          onCreate={() => setSelected("new")}
        />
        {editing ? (
          // A save changes updatedAt: the editor restarts from the saved template.
          <TemplateEditor
            key={current ? `${current.id}-${current.updatedAt}` : "new"}
            template={current}
            onSaved={(template) => setSelected(template.id)}
            onDeleted={() => setSelected(undefined)}
          />
        ) : (
          <EmptyState
            title="Aucun modèle."
            description="Créez un modèle pour l'utiliser dans vos mails aux clients."
          />
        )}
      </div>
    </div>
  );
}
