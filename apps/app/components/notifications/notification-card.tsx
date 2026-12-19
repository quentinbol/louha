import Link from "next/link";
import { ViewTransition } from "react";
import { toPlainAnswer } from "@/components/assistant/answer/blocks";
import { conversationHref, sharedNames } from "@/components/assistant/new-chat";
import { Orb } from "@/components/assistant/orb";
import { type ConversationSummary, useGetConversationQuery } from "@/lib/api/assistant";
import { ago } from "./ago";
import { useNotifications } from "./notifications-provider";
import { previewOf } from "./preview";

/**
 * A conversation to open. Its orb and title move into the chat, where they become the
 * assistant's orb and the question (ExchangeView has the same names).
 */
export function NotificationCard({ conversation }: { conversation: ConversationSummary }) {
  const { startOpening } = useNotifications();
  const { id, title, lastMessageAt } = conversation;
  const { data } = useGetConversationQuery(id);
  const answer = data?.messages.find((message) => message.role === "assistant");
  const names = sharedNames(id);

  return (
    <Link
      href={conversationHref(id)}
      onClick={startOpening}
      className="flex gap-3 rounded-lg p-2.5 text-left transition-colors hover:bg-muted"
    >
      <ViewTransition name={names.orb} share="chat-orb" default="none">
        <span className="size-7 shrink-0">
          <Orb state="composing" size={28} paused />
        </span>
      </ViewTransition>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <ViewTransition name={names.question} share="chat-question" default="none">
            <span className="min-w-0 truncate text-[13px] font-semibold">{title}</span>
          </ViewTransition>
          <span className="ml-auto shrink-0 text-[11px] text-muted-foreground tabular-nums">
            {ago(lastMessageAt)}
          </span>
        </span>
        {/* Two lines are kept while it loads: the card does not grow under the pointer. */}
        <span className="mt-0.5 line-clamp-2 min-h-[2lh] text-xs leading-relaxed text-muted-foreground">
          {answer && previewOf(toPlainAnswer(answer.content))}
        </span>
      </span>
    </Link>
  );
}
