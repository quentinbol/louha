"use client";

import { cn } from "cn";
import { Send } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { MarkedTextarea } from "@/components/mail/marked-textarea";
import { Marked } from "@/components/mail/marks";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useSaveProposalMutation, useSendProposalMutation } from "@/lib/api/brain";
import type { ContractCard, Facts, Proposal, ProposalChanges } from "@/lib/api/brain-types";
import {
  type MailTemplate,
  useGetMailValuesQuery,
  useGetMailVariablesQuery,
} from "@/lib/api/mail-templates";
import { fillTemplate, findMarks, leftoverVariables } from "@/lib/domain/mail-template";
import { formatDate } from "@/lib/format";
import { ContractSummary } from "./contract-summary";
import { ProposalStatusBadge } from "./proposal-badges";
import { TemplatePicker } from "./template-picker";

interface ProposalEditorProps {
  card: ContractCard;
  /** Facts computed from the contract card. */
  facts: Facts;
  /** The contract's draft, validated or sent proposal, if there is one. */
  proposal: Proposal | undefined;
}

/**
 * The contract figures, then the email: the manager starts from a template, edits, saves and
 * validates, then sends it to the client. Each contract value quoted in the email is marked in both, with the same number.
 */
export function ProposalEditor({ card, facts: cardFacts, proposal }: ProposalEditorProps) {
  const subjectId = useId();
  const [saved, setSaved] = useState(proposal);
  const [subject, setSubject] = useState(proposal?.subject ?? "");
  const [body, setBody] = useState(proposal?.body ?? "");
  const [saveProposal, saving] = useSaveProposalMutation();
  const [sendProposal, sending] = useSendProposalMutation();
  const values = useGetMailValuesQuery({
    contract: card.contract.reference,
    proposal: saved?.id,
  }).data;
  const labels = useGetMailVariablesQuery().data;
  // Variables of the last template applied; "all" for a text written or saved before.
  const [quoted, setQuoted] = useState<string[] | "all">("all");

  // The card wins over older saved facts.
  const facts = useMemo(() => ({ ...saved?.facts, ...cardFacts }), [saved?.facts, cardFacts]);

  const dirty = subject !== (saved?.subject ?? "") || body !== (saved?.body ?? "");
  const empty = !subject.trim() || !body.trim();
  // {{variables}} the contract has no value for: to fill by hand before validating.
  const leftovers = leftoverVariables(`${subject}\n${body}`);
  const sent = saved?.status === "envoyee";
  const busy = saving.isLoading || sending.isLoading;
  const locked = busy || sent;
  const ready = saved?.status === "validee" && !dirty;
  const marks = useMemo(
    () => (values ? findMarks(`${subject}\n${body}`, values, quoted) : []),
    [subject, body, values, quoted],
  );
  const label = (name: string) => labels?.find((v) => v.name === name)?.label ?? name;

  const applyTemplate = (template: MailTemplate) => {
    if (!values) return;
    setSubject(fillTemplate(template.subject, values));
    setBody(fillTemplate(template.body, values));
    setQuoted(leftoverVariables(`${template.subject}\n${template.body}`));
  };

  const save = async (status: "brouillon" | "validee") => {
    const changes: ProposalChanges = {
      subject,
      body,
      facts,
      status,
      validatedAt: status === "validee" ? new Date().toISOString() : null,
    };
    const result = await saveProposal(
      saved
        ? { id: saved.id, changes }
        : {
            changes: {
              ...changes,
              contractId: card.contract.id,
              clientId: card.contract.client_id,
              // Renewal at the current terms: the plan and price stay those of the contract.
              tier: card.contract.tier,
              annualPrice: card.contract.annual_price,
            },
          },
    );
    if (result.data) setSaved(result.data);
  };

  const send = async () => {
    if (!saved) return;
    const { error } = await sendProposal(saved.id);
    if (!error) setSaved({ ...saved, status: "envoyee", sentAt: new Date().toISOString() });
  };

  const state = () => {
    if (sent) return saved.sentAt ? `Envoyé le ${formatDate(saved.sentAt)}` : "Envoyé";
    if (dirty) return "Modifications non enregistrées";
    if (ready && saved.validatedAt) return `Validé le ${formatDate(saved.validatedAt)}`;
    return saved ? "Enregistré" : "";
  };

  return (
    <>
      <ContractSummary card={card} facts={cardFacts} marks={marks} />
      <Card className="min-w-0 gap-0 overflow-hidden py-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-4 py-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold">Mail au client</h2>
            <ProposalStatusBadge status={saved?.status} />
          </div>
          <span className="text-xs text-muted-foreground">{state()}</span>
        </div>

        <div className="flex flex-col gap-2 border-b px-4 py-3 text-sm">
          <div className="flex items-center gap-3">
            <span className="w-12 shrink-0 text-muted-foreground">À</span>
            <span className="min-w-0 truncate">
              {card.client.email ?? "Pas d'adresse e-mail sur la fiche client"}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <label htmlFor={subjectId} className="w-12 shrink-0 text-muted-foreground">
              Objet
            </label>
            <Input
              id={subjectId}
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              disabled={locked}
              placeholder="Objet du mail"
            />
          </div>
        </div>

        <div className="flex flex-col gap-3 p-4">
          <MarkedTextarea
            value={body}
            marks={marks}
            onChange={(event) => setBody(event.target.value)}
            disabled={locked}
            aria-label="Texte du mail"
            placeholder="Bonjour, …"
            className="min-h-80"
          />
          {marks.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <p className="text-xs text-muted-foreground">
                Chiffres du contrat dans le mail, surlignés de la même couleur dans la fiche
                au-dessus :
              </p>
              <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                {marks.map((mark) => (
                  <li key={mark.n} className="flex items-center gap-1.5">
                    <span className="text-muted-foreground">
                      {mark.variables.map(label).join(" / ")}
                    </span>
                    <Marked mark={mark} className="px-1 font-medium">
                      {mark.value}
                    </Marked>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {saving.isError && (
            <p role="alert" className="text-sm text-danger">
              L'enregistrement a échoué. Réessayez.
            </p>
          )}
          {sending.isError && (
            <p role="alert" className="text-sm text-danger">
              L'envoi a échoué. Le mail n'est pas marqué comme envoyé.
            </p>
          )}
          {sent && (
            <p role="status" className="text-sm text-success">
              {sending.data?.redirected
                ? "Proposition envoyée à la boîte de test : cette adresse n'est pas autorisée en démonstration."
                : "Proposition envoyée au client."}
            </p>
          )}
        </div>

        <div
          className={cn(
            "flex flex-wrap items-center gap-2 border-t bg-muted/40 px-4 py-3",
            sent && "hidden",
          )}
        >
          <TemplatePicker disabled={busy || !values} onPick={applyTemplate} />
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            {leftovers.length > 0 && (
              <span className="text-xs text-warning">
                À compléter : {leftovers.map((name) => `{{${name}}}`).join(", ")}
              </span>
            )}
            <Button variant="outline" onClick={() => save("brouillon")} disabled={busy || !dirty}>
              Enregistrer
            </Button>
            {ready ? (
              <Button onClick={send} disabled={busy || !card.client.email}>
                <Send />
                {sending.isLoading ? "Envoi…" : "Envoyer au client"}
              </Button>
            ) : (
              <Button
                onClick={() => save("validee")}
                disabled={busy || empty || leftovers.length > 0}
              >
                Valider
              </Button>
            )}
          </div>
        </div>
      </Card>
    </>
  );
}
