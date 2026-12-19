import { Elysia, t } from "elysia";
import { currentUser } from "../auth/auth.service";
import { sendEmail, sendProposal } from "./outbound.service";

// Protected like every route by the auth guard: only signed-in users can send as contact@louha.fr.

const addresses = t.Array(t.String(), { minItems: 1, maxItems: 20 });

export const outboundController = new Elysia({ tags: ["outbound"] })
  .post("/emails/send", ({ body }) => sendEmail(body), {
    body: t.Object({
      to: t.Optional(addresses),
      cc: t.Optional(addresses),
      subject: t.Optional(t.String({ maxLength: 300 })),
      text: t.String({ minLength: 1, maxLength: 50_000 }),
      html: t.Optional(t.String({ maxLength: 200_000 })),
      replyToEmailId: t.Optional(
        t.String({ description: "Answer this email (same conversation)" }),
      ),
      clientId: t.Optional(t.String({ format: "uuid" })),
      contractId: t.Optional(t.String({ format: "uuid" })),
    }),
    detail: { summary: "Send an email from contact@louha.fr (new, or a reply to a stored email)" },
  })
  .post(
    "/brain/proposals/:id/send",
    ({ params, body, request }) =>
      sendProposal(params.id, { to: body?.to, senderName: currentUser(request).name }),
    {
      body: t.Optional(
        t.Object({ to: t.Optional(t.String({ description: "Override the client's email" })) }),
      ),
      detail: {
        summary: "Send a renewal proposal to the client and mark it sent",
        description: "A proposal without subject or body uses the renewal email template.",
      },
    },
  );
