import { Elysia, t } from "elysia";
import { env } from "../../config/env";
import { runJob } from "../jobs/scheduler";
import { inboundStatus, ingestReceivedEmail, resend } from "./inbound.service";
import { deliverMockMessages } from "./teams.mock";
import { teamsStatus } from "./teams.service";

export const inboundController = new Elysia({ tags: ["inbound"] })
  /** Resend webhook (event: email.received). Configure: https://api.louha.fr/webhooks/resend */
  .post(
    "/webhooks/resend",
    async ({ request, status }) => {
      if (!resend || !env.RESEND_WEBHOOK_SECRET) {
        return status(503, { error: "Resend webhook is not configured" });
      }
      const payload = await request.text(); // raw body: required for the signature
      let event: ReturnType<typeof resend.webhooks.verify>;
      try {
        event = resend.webhooks.verify({
          payload,
          headers: {
            id: request.headers.get("svix-id") ?? "",
            timestamp: request.headers.get("svix-timestamp") ?? "",
            signature: request.headers.get("svix-signature") ?? "",
          },
          webhookSecret: env.RESEND_WEBHOOK_SECRET,
        });
      } catch {
        return status(401, { error: "Invalid webhook signature" });
      }

      if (event.type === "email.received") {
        const stored = await ingestReceivedEmail(event.data.email_id);
        return { received: true, stored };
      }
      return { received: true, ignored: event.type };
    },
    { parse: "none", detail: { hide: true } },
  )
  .post(
    "/inbound/teams/mock",
    async ({ body }) => {
      const messages = await deliverMockMessages(body ?? {});
      // Read them right away instead of waiting for the next 5-minute run.
      const deadlines = body?.extract === false ? null : await runJob("message_deadlines");
      return { delivered: messages, deadlines };
    },
    {
      body: t.Optional(
        t.Object({
          text: t.Optional(
            t.String({
              maxLength: 4000,
              description: "Your own message; empty = next scripted one",
            }),
          ),
          channel: t.Optional(t.String({ maxLength: 100, examples: ["#commerce"] })),
          author: t.Optional(
            t.String({ maxLength: 120, description: "Employee name, e.g. Rachid Masson" }),
          ),
          count: t.Optional(
            t.Integer({ minimum: 1, maximum: 8, description: "Scripted messages to deliver" }),
          ),
          extract: t.Optional(
            t.Boolean({ description: "Run the deadline job right after (default true)" }),
          ),
        }),
      ),
      detail: {
        summary:
          "Teams simulation (until Microsoft 365 is connected): deliver a channel message as if it came from Teams",
      },
    },
  )
  .get(
    "/inbound/status",
    async () => ({ email: await inboundStatus(), teams: await teamsStatus() }),
    {
      detail: {
        summary: "Live ingestion (Resend emails, Teams messages): configuration, last sync, counts",
      },
    },
  );
