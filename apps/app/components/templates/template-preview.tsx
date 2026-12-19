"use client";

import { skipToken } from "@reduxjs/toolkit/query";
import { MarkedSegments } from "@/components/mail/marks";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetRenewalsQuery } from "@/lib/api/brain";
import { type MailVariable, useGetMailValuesQuery } from "@/lib/api/mail-templates";
import { fillTemplate, findMarks, leftoverVariables, segments } from "@/lib/domain/mail-template";

interface TemplatePreviewProps {
  subject: string;
  body: string;
  variables: MailVariable[] | undefined;
}

/** The template filled with the first upcoming renewal, as the client would read it. */
export function TemplatePreview({ subject, body, variables }: TemplatePreviewProps) {
  const renewals = useGetRenewalsQuery();
  const reference = renewals.data?.data[0]?.reference;
  const values = useGetMailValuesQuery(reference ? { contract: reference } : skipToken);

  const used = leftoverVariables(`${subject}\n${body}`);
  const unknown = variables ? used.filter((name) => !variables.some((v) => v.name === name)) : [];
  const filledSubject = values.data ? fillTemplate(subject, values.data) : subject;
  const filledBody = values.data ? fillTemplate(body, values.data) : body;
  const marks = values.data ? findMarks(`${filledSubject}\n${filledBody}`, values.data, used) : [];
  const empty = leftoverVariables(`${filledSubject}\n${filledBody}`).filter(
    (name) => !unknown.includes(name),
  );

  return (
    <Card className="min-w-0 gap-0 overflow-hidden py-0">
      <div className="border-b bg-muted/40 px-4 py-3">
        <h2 className="text-sm font-semibold">Aperçu</h2>
        <p className="text-xs text-muted-foreground">
          {reference && values.data
            ? `Avec le contrat ${reference} de ${values.data.client_name}`
            : renewals.isError || values.isError
              ? "Aucun contrat à afficher pour l'aperçu."
              : "Chargement d'un contrat d'exemple…"}
        </p>
      </div>
      {renewals.isLoading || values.isLoading ? (
        <Skeleton className="m-4 h-64" />
      ) : (
        <div className="flex flex-col gap-3 p-4 text-sm">
          <p className="font-medium">
            {filledSubject ? (
              <MarkedSegments segments={segments(filledSubject, marks)} />
            ) : (
              "Sans objet"
            )}
          </p>
          <p className="leading-relaxed whitespace-pre-wrap text-foreground/80">
            {filledBody ? (
              <MarkedSegments segments={segments(filledBody, marks)} />
            ) : (
              "Le texte du modèle s'affiche ici."
            )}
          </p>
          {unknown.length > 0 && (
            <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-xs text-danger">
              Variable inconnue : {unknown.map((name) => `{{ ${name} }}`).join(", ")}. Choisissez
              une variable de la liste.
            </p>
          )}
          {values.data && empty.length > 0 && (
            <p className="rounded-md bg-warning-soft px-3 py-2 text-xs text-warning">
              Sans valeur pour ce contrat : {empty.map((name) => `{{ ${name} }}`).join(", ")}. À
              compléter à la main dans le mail.
            </p>
          )}
        </div>
      )}
    </Card>
  );
}
