import { Elysia, t } from "elysia";
import {
  listOutgoingEmails,
  saveOutgoingEmail,
  unscheduleOutgoingEmail,
} from "../outbound/outgoing.service";
import { testMailbox } from "../outbound/recipients";
import { ownerOf } from "./conversations.controller";
import { findOwn } from "./conversations.service";

const uuid = t.String({ format: "uuid" });
const addresses = t.Array(t.String({ maxLength: 254 }), { maxItems: 20 });

/** The emails drafted in a conversation: what the user changed, sent or scheduled. */
export const conversationEmailsController = new Elysia({
  prefix: "/ai/conversations/:id/emails",
  tags: ["ai"],
})
  .get(
    "/",
    async ({ params, request }) => {
      await findOwn(ownerOf(request), params.id);
      return { data: await listOutgoingEmails(params.id), testMailbox: testMailbox() };
    },
    {
      params: t.Object({ id: uuid }),
      detail: { summary: "Drafts of a conversation that were edited, scheduled or sent" },
    },
  )
  .put(
    "/",
    async ({ params, body, request }) => {
      await findOwn(ownerOf(request), params.id);
      return { data: await saveOutgoingEmail(params.id, body) };
    },
    {
      params: t.Object({ id: uuid }),
      body: t.Object({
        messageId: uuid,
        position: t.Integer({ minimum: 0 }),
        to: addresses,
        cc: addresses,
        subject: t.String({ maxLength: 300 }),
        body: t.String({ maxLength: 50_000 }),
        contract: t.Optional(t.String({ maxLength: 20 })),
        replyToEmailId: t.Optional(uuid),
        action: t.Union([t.Literal("enregistrer"), t.Literal("envoyer"), t.Literal("programmer")]),
        sendAt: t.Optional(t.String({ description: "Paris time, e.g. 2026-12-21T09:00" })),
      }),
      detail: {
        summary: "Save, send or schedule a drafted email",
        description: "A failed sending answers 200 with status `echec` and the reason in `error`.",
      },
    },
  )
  .post(
    "/:emailId/unschedule",
    async ({ params, request }) => {
      await findOwn(ownerOf(request), params.id);
      return { data: await unscheduleOutgoingEmail(params.id, params.emailId) };
    },
    {
      params: t.Object({ id: uuid, emailId: uuid }),
      detail: { summary: "Cancel a scheduled email: it becomes a draft again" },
    },
  );
