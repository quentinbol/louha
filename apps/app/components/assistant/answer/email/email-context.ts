import { createContext } from "react";

/** The saved answer a draft belongs to: what the API needs to keep, send or schedule it. */
export interface AnswerRef {
  conversationId: string;
  messageId: string;
}

export const AnswerRefContext = createContext<AnswerRef | null>(null);
