import { Elysia, t } from "elysia";
import { currentUser } from "../auth/auth.service";
import { CHAT_MAX_WAIT_SECONDS } from "./ai.client";
import {
  deleteConversation,
  getConversation,
  listConversations,
  renameConversation,
  sendMessage,
} from "./conversations.service";

const params = t.Object({ id: t.String({ format: "uuid" }) });
const question = t.Object({
  message: t.String({ minLength: 1, maxLength: 20_000, pattern: "\\S" }),
});

/** Chat history. Each user only sees their own conversations, admins included. */
export const conversationsController = new Elysia({ prefix: "/ai/conversations", tags: ["ai"] })
  .get(
    "/",
    ({ query, request }) =>
      listConversations(currentUser(request).id, query.page ?? 1, query.limit ?? 50),
    {
      query: t.Object({
        page: t.Optional(t.Numeric({ minimum: 1 })),
        limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
      }),
      detail: { summary: "My conversations, latest first" },
    },
  )
  .post(
    "/",
    async ({ body, request, server, status }) => {
      server?.timeout(request, CHAT_MAX_WAIT_SECONDS);
      return status(201, { data: await sendMessage(currentUser(request).id, body.message) });
    },
    { body: question, detail: { summary: "Start a conversation: ask a first question" } },
  )
  .get(
    "/:id",
    async ({ params, request }) => ({
      data: await getConversation(currentUser(request).id, params.id),
    }),
    { params, detail: { summary: "One conversation with all its messages" } },
  )
  .post(
    "/:id/messages",
    async ({ params, body, request, server, status }) => {
      server?.timeout(request, CHAT_MAX_WAIT_SECONDS);
      const data = await sendMessage(currentUser(request).id, body.message, params.id);
      return status(201, { data });
    },
    { params, body: question, detail: { summary: "Ask the next question of a conversation" } },
  )
  .patch(
    "/:id",
    async ({ params, body, request }) => ({
      data: await renameConversation(currentUser(request).id, params.id, body.title),
    }),
    {
      params,
      body: t.Object({ title: t.String({ minLength: 1, maxLength: 120, pattern: "\\S" }) }),
      detail: { summary: "Rename a conversation" },
    },
  )
  .delete(
    "/:id",
    async ({ params, request, status }) => {
      await deleteConversation(currentUser(request).id, params.id);
      return status(204, null);
    },
    { params, detail: { summary: "Delete a conversation and its messages" } },
  );
