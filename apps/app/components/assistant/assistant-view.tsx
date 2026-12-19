"use client";

import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { SquarePen } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  assistantError,
  useGetAssistantStatusQuery,
  useLazyGetConversationQuery,
  useListConversationsQuery,
  useSendMessageMutation,
} from "@/lib/api/assistant";
import { Composer } from "./composer";
import { type Answer, type Exchange, toExchanges } from "./conversation";
import { ExchangeView } from "./exchange-view";
import { Welcome } from "./welcome";

/** Why the assistant cannot answer at all, or null when it can (or we don't know yet). */
function useUnavailable() {
  // Checked again each time the page opens: the API may have been redeployed since.
  const status = useGetAssistantStatusQuery(undefined, { refetchOnMountOrArgChange: true });
  const conversations = useListConversationsQuery();
  if ((conversations.error as FetchBaseQueryError | undefined)?.status === 404) {
    return "Le chat n'est pas encore déployé sur l'API : il faut la redémarrer avec sa dernière version.";
  }
  if (status.data && !status.data.configured)
    return "Claude n'est pas configuré sur l'API (clé ANTHROPIC_API_KEY).";
  return null;
}

/** Claude with the Louha data tools, in conversations saved per user (/ai/conversations). */
export function AssistantView() {
  const unavailable = useUnavailable();
  const [sendMessage] = useSendMessageMutation();
  const [loadConversation, opening] = useLazyGetConversationQuery();
  const [conversationId, setConversationId] = useState<string>();
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const nextId = useRef(1);
  const thread = useRef<HTMLDivElement>(null);
  const busy = exchanges.some((exchange) => exchange.answer.status === "pending");

  const scrollToEnd = () =>
    requestAnimationFrame(() =>
      thread.current?.scrollTo({ top: thread.current.scrollHeight, behavior: "smooth" }),
    );

  const run = async (id: string, question: string) => {
    const settle = (answer: Answer) => {
      setExchanges((list) => list.map((e) => (e.id === id ? { ...e, answer } : e)));
      scrollToEnd();
    };
    settle({ status: "pending" });
    try {
      const sent = await sendMessage({ conversationId, message: question }).unwrap();
      const reply = sent.messages.find((message) => message.role === "assistant");
      setConversationId(sent.conversation.id);
      settle({
        status: "done",
        text: reply?.content ?? "",
        truncated: sent.truncated,
        toolCalls: reply?.toolCalls ?? [],
      });
    } catch (error) {
      settle({ status: "error", message: assistantError(error) });
    }
  };

  const send = (question: string) => {
    const id = `local-${nextId.current++}`;
    // A failed question was never saved: drop it, so the page matches the saved conversation.
    setExchanges((list) => [
      ...list.filter((exchange) => exchange.answer.status !== "error"),
      { id, question, askedAt: new Date(), answer: { status: "pending" } },
    ]);
    run(id, question);
  };

  const open = async (id: string) => {
    const { data: conversation } = await loadConversation(id);
    if (!conversation) return; // Welcome shows the failure
    setConversationId(conversation.id);
    setExchanges(toExchanges(conversation.messages));
    scrollToEnd();
  };

  const reset = () => {
    setConversationId(undefined);
    setExchanges([]);
  };

  return (
    <main className="flex h-svh min-h-0 flex-col bg-[radial-gradient(50%_40%_at_50%_-10%,color-mix(in_oklab,var(--primary)_10%,transparent),transparent_70%)]">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border-subtle px-4 md:px-6">
        <SidebarTrigger className="-ml-1.5 text-muted-foreground md:hidden" />
        <h1 className="shrink-0 text-sm font-semibold">Assistant</h1>
        {exchanges[0] && (
          <p className="min-w-0 truncate text-[13px] text-muted-foreground">
            · {exchanges[0].question}
          </p>
        )}
        {exchanges.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto"
            aria-label="Nouvelle conversation"
            disabled={busy}
            onClick={reset}
          >
            <SquarePen />
            <span className="hidden sm:inline">Nouvelle conversation</span>
          </Button>
        )}
      </header>
      <div ref={thread} className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-3xl flex-col gap-10 px-4 py-6 md:px-6">
          {exchanges.length === 0 ? (
            <Welcome
              disabled={Boolean(unavailable)}
              onAsk={send}
              onOpen={open}
              opening={opening.isFetching}
              openFailed={opening.isError}
            />
          ) : (
            exchanges.map((exchange, i) => (
              <ExchangeView
                key={exchange.id}
                exchange={exchange}
                // Only the last question can be sent again: the saved conversation ends there.
                onRetry={
                  i === exchanges.length - 1 ? () => run(exchange.id, exchange.question) : undefined
                }
              />
            ))
          )}
        </div>
      </div>
      <div className="mx-auto w-full max-w-3xl shrink-0 px-4 pt-2 pb-3 md:px-6 md:pb-4">
        {unavailable && (
          <p
            role="status"
            className="mb-2 rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning"
          >
            {unavailable}
          </p>
        )}
        <Composer disabled={Boolean(unavailable)} busy={busy} onSend={send} />
        <p className="mt-2 text-center text-[11px] text-muted-foreground">
          L'assistant lit les contrats, clients, emails et le planning de Louha. Vérifiez les
          chiffres importants avant de les envoyer.
        </p>
      </div>
    </main>
  );
}
