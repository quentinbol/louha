import type Anthropic from "@anthropic-ai/sdk";
import { badRequest, HttpError } from "../../common/http-error";
import { AI_MODEL, getAiClient, toHttpError } from "./ai.client";

const MAX_TOKENS = 16_000;

const CHAT_SYSTEM = `You are the assistant of Louha, a tool used by the staff of Brévane Froid & Cuisine, a French
refrigeration and professional kitchen repair company with branches in Paris and Lyon.
Answer in the user's language, briefly and concretely.
You have no access to the company's data in this conversation: when a question needs a client,
contract or figure that the user has not given you, say so instead of guessing.`;

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface GenerateOptions {
  system: string;
  messages: ChatMessage[];
  /** How much the model thinks before answering: raise it for harder tasks. */
  effort?: "low" | "medium" | "high";
}

/** One Claude call returning text. Base of every /ai feature. */
export const generateText = async ({ system, messages, effort = "low" }: GenerateOptions) => {
  let response: Anthropic.Beta.BetaMessage;
  try {
    response = await getAiClient().beta.messages.create({
      model: AI_MODEL,
      max_tokens: MAX_TOKENS,
      output_config: { effort },
      // If a safety classifier declines by mistake, the API retries on another model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system,
      messages,
    });
  } catch (error) {
    throw toHttpError(error);
  }

  if (response.stop_reason === "refusal") throw new HttpError(422, "AI declined this request");
  return {
    text: response.content.map((block) => (block.type === "text" ? block.text : "")).join(""),
    /** true = the answer was cut at the token limit. */
    truncated: response.stop_reason === "max_tokens",
    model: response.model,
    usage: {
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
    },
  };
};

export const chat = (messages: ChatMessage[]) => {
  if (messages[0]?.role !== "user" || messages.at(-1)?.role !== "user") {
    throw badRequest("The first and last messages must come from the user");
  }
  return generateText({ system: CHAT_SYSTEM, messages });
};
