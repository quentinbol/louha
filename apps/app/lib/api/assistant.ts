import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { baseApi } from "./base-api";

export interface AssistantStatus {
  /** false: the API has no Claude key. */
  configured: boolean;
  model: string;
}

/** A Louha data tool Claude ran before answering (the same tools as the MCP server). */
export interface ToolCall {
  name: string;
  input: Record<string, unknown>;
}

export interface ConversationSummary {
  id: string;
  title: string;
  createdAt: string;
  lastMessageAt: string;
}

export interface ConversationMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  toolCalls: ToolCall[];
  createdAt: string;
}

export interface Conversation extends ConversationSummary {
  messages: ConversationMessage[];
}

/** The question and Claude's answer, saved together once Claude has answered. */
export interface SentMessage {
  conversation: ConversationSummary;
  messages: ConversationMessage[];
  /** true: the answer was cut at the length limit. */
  truncated: boolean;
}

const assistantApi = baseApi.enhanceEndpoints({ addTagTypes: ["Conversation"] }).injectEndpoints({
  endpoints: (build) => ({
    getAssistantStatus: build.query<AssistantStatus, void>({ query: () => "/ai/status" }),
    /** This visitor's own conversations, latest first (the API's largest page). */
    listConversations: build.query<ConversationSummary[], void>({
      query: () => "/ai/conversations?limit=100",
      transformResponse: (response: { data: ConversationSummary[] }) => response.data,
      providesTags: ["Conversation"],
    }),
    getConversation: build.query<Conversation, string>({
      query: (id) => `/ai/conversations/${id}`,
      transformResponse: (response: { data: Conversation }) => response.data,
    }),
    renameConversation: build.mutation<void, { id: string; title: string }>({
      query: ({ id, title }) => ({
        url: `/ai/conversations/${id}`,
        method: "PATCH",
        body: { title },
      }),
      invalidatesTags: ["Conversation"],
    }),
    deleteConversation: build.mutation<void, string>({
      query: (id) => ({ url: `/ai/conversations/${id}`, method: "DELETE" }),
      invalidatesTags: ["Conversation"],
    }),
    /** Starts a conversation, or continues `conversationId`. Claude reads the saved history. */
    sendMessage: build.mutation<SentMessage, { conversationId?: string; message: string }>({
      query: ({ conversationId, message }) => ({
        url: conversationId ? `/ai/conversations/${conversationId}/messages` : "/ai/conversations",
        method: "POST",
        body: { message },
      }),
      transformResponse: (response: { data: SentMessage }) => response.data,
      invalidatesTags: ["Conversation"],
    }),
  }),
});

export const {
  useGetAssistantStatusQuery,
  useListConversationsQuery,
  useLazyGetConversationQuery,
  useRenameConversationMutation,
  useDeleteConversationMutation,
  useSendMessageMutation,
} = assistantApi;

const ERRORS: Record<number, string> = {
  404: "Cette conversation n'existe plus. Commencez-en une nouvelle.",
  409: "Un autre message vient d'être envoyé dans cette conversation. Réessayez.",
  422: "Claude a refusé de répondre à cette question.",
  502: "Claude n'a pas pu terminer sa réponse. Réessayez.",
  503: "Claude est indisponible pour le moment. Réessayez dans un instant.",
  504: "Claude a mis trop de temps à répondre. Réessayez.",
};

export const assistantError = (error: unknown) => {
  const status = (error as FetchBaseQueryError | undefined)?.status;
  return (typeof status === "number" && ERRORS[status]) || "La réponse a échoué. Réessayez.";
};
