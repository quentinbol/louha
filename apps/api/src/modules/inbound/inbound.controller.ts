import { Elysia } from "elysia";
import { env } from "../../config/env";
import { inboundStatus, ingestReceivedEmail, resend } from "./inbound.service";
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
  .get(
    "/inbound/status",
    async () => ({ email: await inboundStatus(), teams: await teamsStatus() }),
    {
      detail: {
        summary: "Live ingestion (Resend emails, Teams messages): configuration, last sync, counts",
      },
    },
  );
