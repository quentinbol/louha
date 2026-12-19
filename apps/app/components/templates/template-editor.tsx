"use client";

import { Trash2 } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  type MailTemplate,
  type MailTemplateText,
  mailTemplateError,
  useDeleteMailTemplateMutation,
  useGetMailVariablesQuery,
  useSaveMailTemplateMutation,
} from "@/lib/api/mail-templates";
import { TemplatePreview } from "./template-preview";
import { VariableChips } from "./variable-chips";

const BLANK: MailTemplateText = { name: "Nouveau modèle", subject: "", body: "" };

interface TemplateEditorProps {
  /** undefined: a new template, created on the first save. */
  template: MailTemplate | undefined;
  onSaved: (template: MailTemplate) => void;
  onDeleted: () => void;
}

type Field = "subject" | "body";

export function TemplateEditor({ template, onSaved, onDeleted }: TemplateEditorProps) {
  const id = useId();
  const saved = template ?? BLANK;
  const [draft, setDraft] = useState<MailTemplateText>(saved);
  const variables = useGetMailVariablesQuery().data;
  const [saveTemplate, saving] = useSaveMailTemplateMutation();
  const [deleteTemplate, deleting] = useDeleteMailTemplateMutation();
  const fields = {
    subject: useRef<HTMLInputElement>(null),
    body: useRef<HTMLTextAreaElement>(null),
  };
  const lastField = useRef<Field>("body");

  const dirty =
    !template || (["name", "subject", "body"] as const).some((key) => draft[key] !== saved[key]);
  const complete = draft.name.trim() && draft.subject.trim() && draft.body.trim();
  const busy = saving.isLoading || deleting.isLoading;
  const set = (key: keyof MailTemplateText, value: string) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const insert = (name: string) => {
    const field = lastField.current;
    const element = fields[field].current;
    const token = `{{ ${name} }}`;
    const value = draft[field];
    const start = element?.selectionStart ?? value.length;
    const end = element?.selectionEnd ?? value.length;
    set(field, value.slice(0, start) + token + value.slice(end));
    requestAnimationFrame(() => {
      element?.focus();
      element?.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const save = async () => {
    const text = { ...draft, name: draft.name.trim() };
    const result = await saveTemplate({ id: template?.id, text });
    if (result.data) onSaved(result.data);
  };

  const remove = async () => {
    if (!template) return onDeleted();
    if (!window.confirm(`Supprimer le modèle « ${template.name} » pour toute l'équipe ?`)) return;
    const result = await deleteTemplate(template.id);
    if (!result.error) onDeleted();
  };

  return (
    <div className="grid min-w-0 items-start gap-6 @5xl:grid-cols-2">
      <Card className="min-w-0 gap-4 p-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-name`} className="text-xs font-medium text-muted-foreground">
            Nom du modèle
          </label>
          <Input
            id={`${id}-name`}
            value={draft.name}
            maxLength={80}
            onChange={(event) => set("name", event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-subject`} className="text-xs font-medium text-muted-foreground">
            Objet du mail
          </label>
          <Input
            id={`${id}-subject`}
            ref={fields.subject}
            value={draft.subject}
            maxLength={300}
            onFocus={() => {
              lastField.current = "subject";
            }}
            onChange={(event) => set("subject", event.target.value)}
            placeholder="Votre contrat {{ contract_reference }}"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-body`} className="text-xs font-medium text-muted-foreground">
            Texte du mail
          </label>
          <Textarea
            id={`${id}-body`}
            ref={fields.body}
            value={draft.body}
            onFocus={() => {
              lastField.current = "body";
            }}
            onChange={(event) => set("body", event.target.value)}
            placeholder="Bonjour {{ contact_name }}, …"
            className="min-h-72 leading-relaxed"
          />
        </div>
        <VariableChips variables={variables} onInsert={insert} />
        {(saving.isError || deleting.isError) && (
          <p role="alert" className="text-sm text-danger">
            {saving.isError
              ? mailTemplateError(saving.error)
              : "La suppression a échoué. Réessayez."}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2 border-t pt-4">
          <Button
            variant="ghost"
            onClick={remove}
            disabled={busy}
            className="text-danger hover:text-danger"
          >
            <Trash2 />
            {template ? "Supprimer" : "Annuler"}
          </Button>
          <span className="ml-auto text-xs text-muted-foreground">
            {dirty ? "Modifications non enregistrées" : "Enregistré pour toute l'équipe"}
          </span>
          <Button disabled={busy || !dirty || !complete} onClick={save}>
            Enregistrer
          </Button>
        </div>
      </Card>
      <TemplatePreview subject={draft.subject} body={draft.body} variables={variables} />
    </div>
  );
}
