"use client";

import { usePathname } from "next/navigation";
import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from "react";

/** Address of the assistant; the open conversation is in it, so a reload finds it again. */
export const ASSISTANT_PATH = "/assistant";
export const CONVERSATION_PARAM = "conversation";
export const conversationHref = (id: string) => `${ASSISTANT_PATH}?${CONVERSATION_PARAM}=${id}`;

/** What moves from a notification to the first exchange of its conversation. */
export const sharedNames = (conversationId: string) => ({
  orb: `chat-orb-${conversationId}`,
  question: `chat-question-${conversationId}`,
});

interface NewChat {
  /** Goes up at each request: an unsaved chat has no address of its own to leave. */
  requests: number;
  startNew: () => void;
}

const NewChatContext = createContext<NewChat | null>(null);

/** Lets the sidebar clear the conversation on screen. */
export function NewChatProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [requests, setRequests] = useState(0);
  const startNew = useCallback(() => {
    setRequests((count) => count + 1);
    if (pathname === ASSISTANT_PATH) window.history.pushState(null, "", ASSISTANT_PATH);
  }, [pathname]);
  const value = useMemo(() => ({ requests, startNew }), [requests, startNew]);
  return <NewChatContext value={value}>{children}</NewChatContext>;
}

export function useNewChat() {
  const value = useContext(NewChatContext);
  if (!value) throw new Error("useNewChat needs NewChatProvider");
  return value;
}
