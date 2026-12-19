"use client";

import { cn } from "cn";
import { CalendarClock, ChevronDown, CircleCheck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  type ConversationEmail,
  useUnscheduleConversationEmailMutation,
} from "@/lib/api/conversation-emails";
import { formatWhen } from "./schedule";

interface EmailReceiptProps {
  conversationId: string;
  email: ConversationEmail;
  testMailbox: string | null;
}

/** An email the user sent or scheduled: where it stands, and its text on demand. */
export function EmailReceipt({ conversationId, email, testMailbox }: EmailReceiptProps) {
  const [unschedule, canceling] = useUnscheduleConversationEmailMutation();
  const scheduled = email.status === "programme";
  const sent = email.status === "envoye";
  const Icon = sent ? CircleCheck : scheduled ? CalendarClock : Loader2;

  return (
    <section className="overflow-hidden rounded-xl border bg-card text-[13px] text-foreground shadow-sm motion-safe:animate-in motion-safe:duration-300 motion-safe:fade-in">
      <div className="flex flex-wrap items-center gap-3 px-4 py-3">
        <span
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-full",
            sent ? "bg-success-soft text-success" : "bg-info-soft text-info",
          )}
        >
          <Icon className={cn("size-4", !sent && !scheduled && "animate-spin")} />
        </span>
        <div role="status" className="min-w-0 flex-1">
          <p className="font-semibold">
            {sent
              ? `Email envoyé${email.sentAt ? ` ${formatWhen(email.sentAt)}` : ""}`
              : scheduled && email.sendAt
                ? `Envoi programmé ${formatWhen(email.sendAt)}`
                : "Envoi en cours…"}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            À {[...email.to, ...email.cc].join(", ")}
          </p>
        </div>
        {scheduled && (
          <Button
            variant="outline"
            size="sm"
            disabled={canceling.isLoading}
            onClick={() => unschedule({ conversationId, id: email.id })}
          >
            Annuler et modifier
          </Button>
        )}
      </div>
      {canceling.isError && (
        <p role="alert" className="px-4 pb-3 text-xs text-danger">
          L'envoi n'a pas pu être annulé : il est peut-être déjà parti.
        </p>
      )}
      {email.redirected && testMailbox && (
        <p className="px-4 pb-3 text-xs text-warning">
          Mode démo : {sent ? "livré" : "sera livré"} à {testMailbox} à la place des clients.
        </p>
      )}
      <details className="group border-t border-border-subtle">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2 text-muted-foreground hover:text-foreground">
          <span className="min-w-0 flex-1 truncate">{email.subject}</span>
          <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" />
        </summary>
        <p className="px-4 pt-1 pb-4 leading-relaxed whitespace-pre-wrap">{email.body}</p>
      </details>
    </section>
  );
}
