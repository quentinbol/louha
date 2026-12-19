import type { Conversation, ToolCall } from "@/lib/api/assistant";
import type { AnswerRef } from "./answer/email/email-context";

export type Answer =
  | { status: "pending" }
  | { status: "done"; text: string; truncated: boolean; toolCalls: ToolCall[]; saved: AnswerRef }
  | { status: "error"; message: string };

export interface Exchange {
  id: string;
  question: string;
  askedAt: Date;
  answer: Answer;
}

/** A saved conversation as question/answer pairs: the API stores them in that order. */
export const toExchanges = ({ id, messages }: Pick<Conversation, "id" | "messages">): Exchange[] =>
  messages.flatMap((message, i) => {
    const reply = messages[i + 1];
    if (message.role !== "user" || reply?.role !== "assistant") return [];
    return [
      {
        id: message.id,
        question: message.content,
        askedAt: new Date(message.createdAt),
        answer: {
          status: "done",
          text: reply.content,
          truncated: false,
          toolCalls: reply.toolCalls,
          saved: { conversationId: id, messageId: reply.id },
        },
      },
    ];
  });

const TOOLS: Record<string, string> = {
  search: "Recherche",
  fetch: "Fiche",
  get_dashboard: "Tableau de bord",
  list_upcoming_renewals: "Échéances",
  list_lost_contracts: "Contrats perdus",
  get_contract: "Contrat",
  get_client: "Client",
  list_inbox: "Boîte de réception",
  list_emails: "Emails",
  get_email: "Email",
  get_schedule: "Planning",
  list_tasks: "Tâches",
  list_documents: "Documents internes",
};

const text = (value: unknown) => (typeof value === "string" && value.trim()) || null;

/** What Claude looked up, in the user's words: "Contrat CT-LY-1266", "Recherche « Vasseur »". */
export const toolCallLabel = ({ name, input }: ToolCall) => {
  const label = TOOLS[name] ?? name;
  const query = text(input.query);
  const detail = query ? `« ${query} »` : (text(input.reference) ?? text(input.technician));
  return detail ? `${label} ${detail}` : label;
};

/** Each lookup once, in the order Claude made them. */
export const sourceLabels = (toolCalls: ToolCall[]) => [...new Set(toolCalls.map(toolCallLabel))];
