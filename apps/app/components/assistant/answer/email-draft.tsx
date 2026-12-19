import { Mail } from "lucide-react";
import { CopyButton } from "../copy-button";
import type { EmailDraft } from "./blocks";

/** An email Claude wrote, to copy. Nothing is sent from here. */
export function EmailDraftBlock({ email }: { email: EmailDraft }) {
  return (
    <section className="overflow-hidden rounded-xl border bg-card text-foreground shadow-sm">
      <header className="flex items-center gap-2 border-b bg-subtle px-4 py-2 text-xs text-muted-foreground">
        <Mail className="size-3.5" />
        <span className="flex-1">Brouillon, non envoyé</span>
        <CopyButton text={`${email.subject}\n\n${email.body}`} />
      </header>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-b border-border-subtle px-4 py-2.5 text-[13px]">
        {email.to && (
          <>
            <dt className="text-muted-foreground">À</dt>
            <dd className="min-w-0 break-words">{email.to}</dd>
          </>
        )}
        <dt className="text-muted-foreground">Objet</dt>
        <dd className="font-medium">{email.subject}</dd>
      </dl>
      <p className="px-4 py-3.5 text-[13px] leading-relaxed whitespace-pre-wrap">{email.body}</p>
    </section>
  );
}
