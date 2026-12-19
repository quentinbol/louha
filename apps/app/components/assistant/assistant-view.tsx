"use client";

import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { SquarePen } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  assistantError,
  useGetAssistantStatusQuery,
  useLazyGetConversationQuery,
  useListConversationsQuery,
  useLoadedConversations,
  useMarkConversationReadMutation,
  useSendMessageMutation,
} from "@/lib/api/assistant";
import { Composer } from "./composer";
import { type Answer, type Exchange, toExchanges } from "./conversation";
import { ExchangeView } from "./exchange-view";
import { CONVERSATION_PARAM, conversationHref, useNewChat } from "./new-chat";
import { Welcome } from "./welcome";

/** Why the assistant cannot answer at all, or null when it can (or we don't know yet). */
function useUnavailable() {
  // Checked again each time the page opens: the API may have been redeployed since.
  const status = useGetAssistantStatusQuery(undefined, { refetchOnMountOrArgChange: true });
  const conversations = useListConversationsQuery();
  if ((conversations.error as FetchBaseQueryError | undefined)?.status === 404) {
    return "Le chat n'est pas encore déployé sur l'API : il faut la redémarrer avec sa dernière version.";
  }
  if (status.data && !status.data.configured) return "L'Assistant n'est pas configuré sur l'API.";
  return null;
}

/** Claude with the Louha data tools, in conversations saved per visitor (/ai/conversations). */
export function AssistantView() {
  const unavailable = useUnavailable();
  const wantedId = useSearchParams().get(CONVERSATION_PARAM);
  const { requests, startNew } = useNewChat();
  const { data: conversations } = useListConversationsQuery();
  const [loadConversation] = useLazyGetConversationQuery();
  const [sendMessage] = useSendMessageMutation();
  const [opening, setOpening] = useState<"loading" | "failed">();
  const loaded = useLoadedConversations();
  const [markRead] = useMarkConversationReadMutation();
  // Already there at the first render: a notification's orb and title move to their place in it.
  const [exchanges, setExchanges] = useState<Exchange[]>(() => {
    const conversation = wantedId && loaded.conversation(wantedId);
    return conversation ? toExchanges(conversation) : [];
  });
  /** Opened for the first time from an automation: its answer unfolds. */
  const [arriving, setArriving] = useState(() =>
    wantedId && loaded.isUnread(wantedId) ? wantedId : null,
  );
  /** Saved conversation on screen, null for a new one. */
  const shownId = useRef<string | null>(null);
  /** Replaced with the conversation on screen, to drop what was still on its way for the last one. */
  const screen = useRef({});
  const seenRequests = useRef(requests);
  const nextId = useRef(1);
  const thread = useRef<HTMLDivElement>(null);
  const busy = exchanges.some((exchange) => exchange.answer.status === "pending");
  const title = conversations?.find(({ id }) => id === wantedId)?.title ?? exchanges[0]?.question;

  const scrollToEnd = () =>
    requestAnimationFrame(() =>
      thread.current?.scrollTo({ top: thread.current.scrollHeight, behavior: "smooth" }),
    );

  /** A long answer reads from its question down, not from its last line. */
  const scrollToLastQuestion = () =>
    requestAnimationFrame(() =>
      thread.current
        ?.querySelector("article:last-of-type")
        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );

  const run = async (id: string, question: string) => {
    const asked = screen.current;
    const settle = (answer: Answer) => {
      setExchanges((list) => list.map((e) => (e.id === id ? { ...e, answer } : e)));
      scrollToLastQuestion();
    };
    settle({ status: "pending" });
    try {
      const conversationId = shownId.current ?? undefined;
      const sent = await sendMessage({ conversationId, message: question }).unwrap();
      // Another conversation was opened meanwhile: the answer is saved, the history has it.
      if (asked !== screen.current) return;
      const reply = sent.messages.find((message) => message.role === "assistant");
      shownId.current = sent.conversation.id;
      window.history.replaceState(null, "", conversationHref(sent.conversation.id));
      if (!reply) throw new Error("No answer");
      settle({
        status: "done",
        text: reply.content,
        truncated: sent.truncated,
        toolCalls: reply.toolCalls,
        saved: { conversationId: sent.conversation.id, messageId: reply.id },
      });
    } catch (error) {
      if (asked === screen.current) settle({ status: "error", message: assistantError(error) });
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

  const show = async (id: string | null) => {
    const current = {};
    screen.current = current;
    shownId.current = id;
    const cached = id ? loaded.conversation(id) : undefined;
    const shown = cached ? toExchanges(cached) : [];
    const firstOpening = id !== null && (id === arriving || loaded.isUnread(id));
    setArriving(firstOpening ? id : null);
    setExchanges(shown);
    setOpening(id && !cached ? "loading" : undefined);
    if (!id) return;
    // An answer not read yet starts at the top.
    if (cached && !firstOpening) scrollToEnd();
    const { data: conversation } = await loadConversation(id);
    if (current !== screen.current) return;
    if (!cached) setOpening(conversation ? undefined : "failed");
    if (!conversation || conversation.messages.length === cached?.messages.length) return;
    // Unless a question was asked meanwhile.
    setExchanges((list) => (list === shown ? toExchanges(conversation) : list));
    if (!firstOpening) scrollToEnd();
  };

  // Leaving the page: an answer still on its way must not change the next page's address.
  // Declared first, so that opening a conversation below still counts after a remount.
  useEffect(
    () => () => {
      screen.current = {};
      shownId.current = null;
    },
    [],
  );

  // The address decides which conversation is on screen (history, reload, back button).
  // biome-ignore lint/correctness/useExhaustiveDependencies: `show` only uses refs and setters
  useEffect(() => {
    if (wantedId !== shownId.current) show(wantedId);
  }, [wantedId]);

  // After `show`, which looks at what is unread.
  const unreadOpen = conversations?.some(({ id, unread }) => unread && id === wantedId);
  useEffect(() => {
    if (unreadOpen && wantedId) markRead(wantedId);
  }, [unreadOpen, wantedId, markRead]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `show` only uses refs and setters
  useEffect(() => {
    if (requests === seenRequests.current) return;
    seenRequests.current = requests;
    show(null);
  }, [requests]);

  const last = exchanges.length - 1;
  const conversation =
    exchanges.length === 0 ? (
      <Welcome disabled={Boolean(unavailable)} onAsk={send} />
    ) : (
      exchanges.map((exchange, i) => (
        <ExchangeView
          key={exchange.id}
          exchange={exchange}
          arriving={i === 0 && arriving !== null && arriving === wantedId}
          sharedId={i === 0 ? (wantedId ?? undefined) : undefined}
          // Only the last question can be sent again: the saved conversation ends there.
          onRetry={i === last ? () => run(exchange.id, exchange.question) : undefined}
          onAsk={i === last && !unavailable ? send : undefined}
        />
      ))
    );

  return (
    <main className="flex h-[calc(100svh-3rem)] min-h-0 flex-col md:h-svh bg-[radial-gradient(50%_40%_at_50%_-10%,color-mix(in_oklab,var(--primary)_10%,transparent),transparent_70%)]">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border-subtle px-4 md:px-6">
        <h1 className="shrink-0 text-sm font-semibold">Assistant</h1>
        {title && <p className="min-w-0 truncate text-[13px] text-muted-foreground">· {title}</p>}
        {/* Larger screens have this button in the sidebar. */}
        {exchanges.length > 0 && (
          <Button
            variant="ghost"
            size="icon-sm"
            className="ml-auto md:hidden"
            aria-label="Nouvelle conversation"
            onClick={startNew}
          >
            <SquarePen />
          </Button>
        )}
      </header>
      <div ref={thread} className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-3xl flex-col gap-10 px-4 py-6 md:px-6">
          {opening === "loading" && <Skeleton className="h-40 w-full" />}
          {opening === "failed" && (
            <div role="alert" className="flex flex-col items-center gap-3 py-16 text-sm">
              <p className="text-danger">Impossible d'ouvrir cette conversation.</p>
              <Button variant="outline" size="sm" onClick={startNew}>
                Nouvelle conversation
              </Button>
            </div>
          )}
          {!opening && conversation}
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
        <Composer disabled={Boolean(unavailable || opening)} busy={busy} onSend={send} />
        <p className="mt-2 text-center text-[11px] text-muted-foreground">
          L'assistant lit les contrats, clients, emails et le planning de Louha. Vérifiez les
          chiffres importants avant de les envoyer.
        </p>
      </div>
    </main>
  );
}
