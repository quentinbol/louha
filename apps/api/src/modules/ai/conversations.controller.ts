import { Elysia, t } from "elysia";
import { badRequest } from "../../common/http-error";
import { currentUser } from "../auth/auth.service";
import { CHAT_MAX_WAIT_SECONDS } from "./ai.client";
import {
  deleteConversation,
  getConversation,
  listConversations,
  markConversationRead,
  type Owner,
  renameConversation,
  sendMessage,
} from "./conversations.service";

const params = t.Object({ id: t.String({ format: "uuid" }) });
const question = t.Object({
  message: t.String({ minLength: 1, maxLength: 20_000, pattern: "\\S" }),
});

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** The app sends `x-visitor-id` (one id per browser), because all its visitors share one account. */
export const ownerOf = (request: Request): Owner => {
  const visitorId = request.headers.get("x-visitor-id");
  if (visitorId !== null && !UUID.test(visitorId)) throw badRequest("Invalid x-visitor-id");
  return { userId: currentUser(request).id, visitorId };
};

/** Chat history. Each user (and visitor of the app) only sees their own, admins included. */
export const conversationsController = new Elysia({ prefix: "/ai/conversations", tags: ["ai"] })
  .get(
    "/",
    ({ query, request }) => listConversations(ownerOf(request), query.page ?? 1, query.limit ?? 50),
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
      return status(201, { data: await sendMessage(ownerOf(request), body.message) });
    },
    { body: question, detail: { summary: "Start a conversation: ask a first question" } },
  )
  .get(
    "/:id",
    async ({ params, request }) => ({
      data: await getConversation(ownerOf(request), params.id),
    }),
    { params, detail: { summary: "One conversation with all its messages" } },
  )
  .post(
    "/:id/messages",
    async ({ params, body, request, server, status }) => {
      server?.timeout(request, CHAT_MAX_WAIT_SECONDS);
      const data = await sendMessage(ownerOf(request), body.message, params.id);
      return status(201, { data });
    },
    { params, body: question, detail: { summary: "Ask the next question of a conversation" } },
  )
  .put(
    "/:id/read",
    async ({ params, request, status }) => {
      await markConversationRead(ownerOf(request), params.id);
      return status(204, null);
    },
    { params, detail: { summary: "Mark a conversation started by an automation as read" } },
  )
  .patch(
    "/:id",
    async ({ params, body, request }) => ({
      data: await renameConversation(ownerOf(request), params.id, body.title),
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
      await deleteConversation(ownerOf(request), params.id);
      return status(204, null);
    },
    { params, detail: { summary: "Delete a conversation and its messages" } },
  );
