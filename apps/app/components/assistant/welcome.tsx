import { MessageSquare } from "lucide-react";
import { useListConversationsQuery } from "@/lib/api/assistant";
import { Orb } from "./orb";

const SUGGESTIONS = [
  "Quels contrats arrivent à échéance ce mois-ci sans proposition envoyée ?",
  "Quels clients perdus nous ont écrit depuis la fin de leur contrat ?",
  "Résume la situation du contrat CT-IDF-1454 avant de l'appeler.",
];

const day = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });

interface WelcomeProps {
  disabled: boolean;
  onAsk: (question: string) => void;
  onOpen: (conversationId: string) => void;
  opening: boolean;
  openFailed: boolean;
}

/** Empty conversation: what the assistant is for, questions to start with, and the last chats. */
export function Welcome({ disabled, onAsk, onOpen, opening, openFailed }: WelcomeProps) {
  const { data: recent = [] } = useListConversationsQuery();

  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center md:py-16">
      <Orb state="breathing" size={64} />
      <h2 className="mt-1 text-xl font-semibold tracking-[-0.01em]">Assistant du gardien</h2>
      <p className="max-w-md text-sm text-muted-foreground">
        Posez une question sur un client, un contrat, une échéance ou le planning : l'assistant va
        chercher les chiffres dans Louha.
      </p>
      <div className="mt-4 flex max-w-xl flex-wrap justify-center gap-2">
        {SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            disabled={disabled}
            onClick={() => onAsk(suggestion)}
            className="rounded-full border bg-card px-3 py-1.5 text-xs font-medium shadow-xs transition-colors hover:border-primary/40 hover:text-primary disabled:pointer-events-none disabled:opacity-50"
          >
            {suggestion}
          </button>
        ))}
      </div>
      {recent.length > 0 && (
        <section className="mt-8 w-full max-w-md text-left">
          <h3 className="mb-2 px-1 text-xs font-medium text-muted-foreground">
            Conversations récentes
          </h3>
          <ul className="divide-y rounded-xl border bg-card">
            {recent.map((conversation) => (
              <li key={conversation.id}>
                <button
                  type="button"
                  disabled={opening}
                  onClick={() => onOpen(conversation.id)}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition-colors hover:bg-muted/60 disabled:opacity-50"
                >
                  <MessageSquare className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate">{conversation.title}</span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    {day.format(new Date(conversation.lastMessageAt))}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {openFailed && (
            <p role="alert" className="mt-2 px-1 text-xs text-danger">
              Impossible d'ouvrir cette conversation. Réessayez.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
