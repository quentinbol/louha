import { baseApi } from "./base-api";

/** envoi = being sent right now. */
export type ConversationEmailStatus = "brouillon" | "programme" | "envoi" | "envoye" | "echec";

/** An email Claude drafted in an answer, as the user left it. Dates are Paris time, without zone. */
export interface ConversationEmail {
  id: string;
  messageId: string;
  /** Where the draft starts in the answer: tells apart several drafts of one answer. */
  position: number;
  status: ConversationEmailStatus;
  to: string[];
  cc: string[];
  subject: string;
  body: string;
  sendAt: string | null;
  sentAt: string | null;
  error: string | null;
  /** Some recipients are replaced by the test mailbox. */
  redirected: boolean;
}

export interface ConversationEmails {
  data: ConversationEmail[];
  /** Gets the emails of customers while the app is a demo. null: everyone is really reached. */
  testMailbox: string | null;
}

export interface SaveEmail {
  conversationId: string;
  messageId: string;
  position: number;
  to: string[];
  cc: string[];
  subject: string;
  body: string;
  contract?: string;
  replyToEmailId?: string;
  action: "enregistrer" | "envoyer" | "programmer";
  sendAt?: string;
}

const editable = ({ status }: ConversationEmail) => status === "brouillon" || status === "echec";

const emailsApi = baseApi
  .enhanceEndpoints({ addTagTypes: ["ConversationEmails"] })
  .injectEndpoints({
    endpoints: (build) => ({
      getConversationEmails: build.query<ConversationEmails, string>({
        query: (conversationId) => `/ai/conversations/${conversationId}/emails`,
        providesTags: ["ConversationEmails"],
      }),
      /** A failed sending is not an error here: the email comes back with the status "echec". */
      saveConversationEmail: build.mutation<ConversationEmail, SaveEmail>({
        query: ({ conversationId, ...body }) => ({
          url: `/ai/conversations/${conversationId}/emails`,
          method: "PUT",
          body,
        }),
        transformResponse: (response: { data: ConversationEmail }) => response.data,
        async onQueryStarted({ conversationId, action }, { dispatch, queryFulfilled }) {
          try {
            const { data: saved } = await queryFulfilled;
            dispatch(
              emailsApi.util.updateQueryData("getConversationEmails", conversationId, (cache) => {
                const index = cache.data.findIndex(({ id }) => id === saved.id);
                // An automatic save answering late must not undo a sending.
                if (index >= 0 && action === "enregistrer" && !editable(cache.data[index])) return;
                if (index >= 0) cache.data[index] = saved;
                else cache.data.push(saved);
              }),
            );
          } catch {
            // Often sent or scheduled from another tab: show where it really stands.
            dispatch(emailsApi.util.invalidateTags(["ConversationEmails"]));
          }
        },
      }),
      unscheduleConversationEmail: build.mutation<void, { conversationId: string; id: string }>({
        query: ({ conversationId, id }) => ({
          url: `/ai/conversations/${conversationId}/emails/${id}/unschedule`,
          method: "POST",
        }),
        invalidatesTags: ["ConversationEmails"],
      }),
    }),
  });

export const {
  useGetConversationEmailsQuery,
  useSaveConversationEmailMutation,
  useUnscheduleConversationEmailMutation,
} = emailsApi;
