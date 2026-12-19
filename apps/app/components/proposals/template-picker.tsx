"use client";

import { FileText } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { type MailTemplate, useListMailTemplatesQuery } from "@/lib/api/mail-templates";

interface TemplatePickerProps {
  disabled: boolean;
  onPick: (template: MailTemplate) => void;
}

/** Picks a template of the Modèles de mails tab; the editor fills it for the contract. */
export function TemplatePicker({ disabled, onPick }: TemplatePickerProps) {
  const { data: templates, isError } = useListMailTemplatesQuery();

  if (templates && !templates.length)
    return (
      <Button asChild variant="outline">
        <Link href="/modeles">
          <FileText />
          Créer un modèle
        </Link>
      </Button>
    );

  return (
    <Select
      value=""
      disabled={disabled || !templates}
      onValueChange={(id) => {
        const template = templates?.find((t) => t.id === id);
        if (template) onPick(template);
      }}
    >
      <SelectTrigger aria-label="Partir d'un modèle" className="w-56 bg-card">
        <FileText className="text-muted-foreground" />
        <SelectValue placeholder={isError ? "Modèles indisponibles" : "Partir d'un modèle"} />
      </SelectTrigger>
      <SelectContent>
        {templates?.map((template) => (
          <SelectItem key={template.id} value={template.id}>
            {template.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
