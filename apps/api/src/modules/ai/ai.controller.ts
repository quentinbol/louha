import { Elysia, t } from "elysia";
import { AI_MODEL, CHAT_MAX_WAIT_SECONDS, isAiConfigured } from "./ai.client";
import { chat } from "./ai.service";

const message = t.Object({
  role: t.Union([t.Literal("user"), t.Literal("assistant")]),
  content: t.String({ minLength: 1, maxLength: 20_000 }),
});

export const aiController = new Elysia({ prefix: "/ai", tags: ["ai"] })
  .get("/status", () => ({ configured: isAiConfigured, model: AI_MODEL }), {
    detail: { summary: "Whether the Claude API key is set, and the model used" },
  })
  .post(
    "/chat",
    ({ body, request, server }) => {
      // Bun closes idle connections after a few seconds, before a long answer is ready.
      server?.timeout(request, CHAT_MAX_WAIT_SECONDS);
      return chat(body.messages);
    },
    {
      body: t.Object({ messages: t.Array(message, { minItems: 1, maxItems: 50 }) }),
      detail: {
        summary: "Ask Claude without saving anything. For a saved chat, see /ai/conversations",
      },
    },
  );
