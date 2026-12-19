"use client";

import { CalendarClock, FlaskConical, Loader2, Mail, Send } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  type ConversationEmail,
  type SaveEmail,
  useSaveConversationEmailMutation,
} from "@/lib/api/conversation-emails";
import { CopyButton } from "../../copy-button";
import type { EmailDraft } from "../blocks";
import type { AnswerRef } from "./email-context";
import { isAddress, RecipientsField } from "./recipients-field";
import { formatWhen, isFuture } from "./schedule";
import { ScheduleMenu } from "./schedule-menu";

const AUTOSAVE_MS = 1000;

interface EmailEditorProps {
  answer: AnswerRef;
  position: number;
  /** What Claude wrote. */
  draft: EmailDraft;
  /** What the user already changed, which wins over the draft. */
  saved?: ConversationEmail;
  testMailbox: string | null;
}

type Fields = Pick<SaveEmail, "to" | "cc" | "subject" | "body">;

const failure = (error: string) =>
  error.startsWith("Interrupted")
    ? "L'envoi a été interrompu. Vérifiez que l'email n'est pas déjà parti avant de réessayer."
    : "L'envoi a échoué. Vérifiez les adresses, puis réessayez.";

/** The email Claude prepared, filled in: the user corrects it, then sends or schedules it. */
export function EmailEditor({ answer, position, draft, saved, testMailbox }: EmailEditorProps) {
  const subjectId = useId();
  const [fields, setFields] = useState<Fields>(() => {
    const { to, cc, subject, body } = saved ?? draft;
    return { to, cc, subject, body };
  });
  const [withCc, setWithCc] = useState(fields.cc.length > 0);
  const [saveEmail, saving] = useSaveConversationEmailMutation();
  const [autosave, autosaving] = useSaveConversationEmailMutation();
  /** Changes not saved yet. */
  const unsaved = useRef<Fields | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const request = (values: Fields): Omit<SaveEmail, "action"> => ({
    ...answer,
    ...values,
    position,
    contract: draft.contract,
    replyToEmailId: draft.replyToEmailId,
  });

  const flush = () => {
    clearTimeout(timer.current);
    if (unsaved.current) autosave({ ...request(unsaved.current), action: "enregistrer" });
    unsaved.current = null;
  };

  // Leaving the conversation keeps the last changes.
  const flushRef = useRef(flush);
  flushRef.current = flush;
  useEffect(() => () => flushRef.current(), []);

  const change = (changes: Partial<Fields>) => {
    const next = { ...fields, ...changes };
    setFields(next);
    unsaved.current = next;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => flushRef.current(), AUTOSAVE_MS);
  };

  const leave = (action: "envoyer" | "programmer", sendAt?: string) => {
    clearTimeout(timer.current);
    unsaved.current = null;
    saveEmail({ ...request(fields), action, sendAt });
  };

  const busy = saving.isLoading;
  const recipients = [...fields.to, ...fields.cc];
  const ready =
    fields.to.length > 0 &&
    recipients.every(isAddress) &&
    fields.subject.trim() !== "" &&
    fields.body.trim() !== "";
  const ownDomain = testMailbox?.slice(testMailbox.indexOf("@"));
  const demo = ownDomain && recipients.some((address) => !address.endsWith(ownDomain));
  // Asked for by the user in the question. Past by now: they choose again.
  const proposed = draft.sendAt && isFuture(draft.sendAt) ? draft.sendAt : undefined;
  const error = saving.isError
    ? "L'email n'a pas pu être envoyé ni programmé. Réessayez."
    : saved?.status === "echec" && !busy
      ? failure(saved.error ?? "")
      : null;

  return (
    <section
      aria-label="Email à envoyer"
      className="overflow-hidden rounded-xl border bg-card text-[13px] text-foreground shadow-md transition-[border-color,box-shadow] focus-within:border-primary/40 focus-within:ring-[3px] focus-within:ring-primary/10"
    >
      <header className="flex items-center gap-2 border-b bg-subtle px-4 py-2.5">
        <Mail className="size-4 text-primary" />
        <h4 className="font-semibold">{draft.replyToEmailId ? "Réponse" : "Nouvel email"}</h4>
        {draft.contract && (
          <span className="font-mono text-xs text-muted-foreground">{draft.contract}</span>
        )}
        <span aria-live="polite" className="ml-auto text-xs text-muted-foreground">
          {autosaving.isLoading
            ? "Enregistrement…"
            : autosaving.isError
              ? "Modifications non enregistrées"
              : autosaving.isSuccess
                ? "Brouillon enregistré"
                : "Brouillon"}
        </span>
      </header>

      <div className="relative">
        <RecipientsField
          label="À"
          value={fields.to}
          disabled={busy}
          onChange={(to) => change({ to })}
        />
        {!withCc && (
          <button
            type="button"
            disabled={busy}
            onClick={() => setWithCc(true)}
            className="absolute top-2 right-4 py-0.5 text-xs text-muted-foreground hover:text-foreground"
          >
            Cc
          </button>
        )}
      </div>
      {withCc && (
        <RecipientsField
          label="Cc"
          value={fields.cc}
          disabled={busy}
          onChange={(cc) => change({ cc })}
        />
      )}
      <div className="flex items-center gap-3 border-b border-border-subtle px-4 py-2">
        <label htmlFor={subjectId} className="w-10 shrink-0 text-muted-foreground">
          Objet
        </label>
        <input
          id={subjectId}
          value={fields.subject}
          maxLength={300}
          disabled={busy}
          onChange={({ target }) => change({ subject: target.value })}
          className="h-6 min-w-0 flex-1 bg-transparent font-medium outline-none"
        />
      </div>
      <textarea
        aria-label="Texte de l'email"
        value={fields.body}
        maxLength={50_000}
        disabled={busy}
        onChange={({ target }) => change({ body: target.value })}
        className="field-sizing-content block max-h-[28rem] min-h-40 w-full resize-none bg-transparent px-4 py-3.5 leading-relaxed outline-none"
      />

      {demo && (
        <p className="mx-4 mb-3 flex items-start gap-2 rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning">
          <FlaskConical className="mt-px size-3.5 shrink-0" />
          Mode démo : sauf adresse autorisée, l'email arrive à {testMailbox} et non chez le
          destinataire.
        </p>
      )}
      {error && (
        <p role="alert" className="mx-4 mb-3 rounded-lg bg-danger-soft px-3 py-2 text-danger">
          {error}
        </p>
      )}

      <footer className="flex flex-wrap items-center gap-2 border-t bg-subtle px-4 py-2.5">
        <CopyButton text={`${fields.subject}\n\n${fields.body}`} />
        <div className="ml-auto flex flex-wrap justify-end gap-2">
          <ScheduleMenu
            disabled={busy || !ready}
            onSchedule={(when) => leave("programmer", when)}
          />
          <Button
            size="sm"
            variant={proposed ? "outline" : "default"}
            disabled={busy || !ready}
            onClick={() => leave("envoyer")}
          >
            {busy ? <Loader2 className="animate-spin" /> : <Send />}
            {busy ? "Envoi…" : proposed ? "Envoyer maintenant" : "Envoyer"}
          </Button>
          {proposed && (
            <Button
              size="sm"
              disabled={busy || !ready}
              onClick={() => leave("programmer", proposed)}
            >
              <CalendarClock />
              Envoyer {formatWhen(proposed)}
            </Button>
          )}
        </div>
      </footer>
    </section>
  );
}
