import type Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { badRequest, HttpError } from "../../common/http-error";
import { LOUHA_INSTRUCTIONS, louhaTools } from "../mcp/tools";
import { AI_MODEL, getAiClient, toHttpError } from "./ai.client";

const MAX_TOKENS = 16_000;

const CHAT_SYSTEM = `You are the assistant of Louha, a tool used by the staff of Brévane Froid & Cuisine.
Answer briefly and concretely, in the user's language.

${LOUHA_INSTRUCTIONS}

You have read-only tools over the company's data (the same ones as the Louha MCP server): use them
whenever a question is about a client, a contract, a figure, an email or the schedule, and base
every number on what they return. If the tools do not have the answer, say so instead of guessing.`;

/** Most tool rounds per question: enough for search -> card -> compare, without endless loops. */
const MAX_TOOL_ROUNDS = 8;
/** Keeps one tool result from flooding the context (a contract card is ~15k characters). */
const MAX_TOOL_RESULT_CHARS = 40_000;

/** The shared Louha tools, wrapped for the SDK's tool runner. Errors come back as text, not crashes. */
const chatTools = louhaTools.map((tool) =>
  betaZodTool({
    name: tool.name,
    description: tool.description,
    inputSchema: z.object(tool.input),
    run: async (args) => {
      try {
        return JSON.stringify(await tool.run(args)).slice(0, MAX_TOOL_RESULT_CHARS);
      } catch (error) {
        if (error instanceof HttpError) return `Error: ${error.message}`;
        console.error(`[ai] tool ${tool.name} failed:`, error);
        return "Error: this tool failed, try another approach";
      }
    },
  }),
);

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

/** Claude with the Louha data tools: it calls them as needed, then answers. Used by the chat and the jobs. */
export const runWithTools = async ({
  system,
  messages,
  effort = "medium",
  maxRounds = MAX_TOOL_ROUNDS,
}: GenerateOptions & { maxRounds?: number }) => {
  let response: Anthropic.Beta.BetaMessage;
  const toolCalls: { name: string; input: unknown }[] = [];
  try {
    const runner = getAiClient().beta.messages.toolRunner({
      model: AI_MODEL,
      max_tokens: MAX_TOKENS,
      output_config: { effort },
      // If a safety classifier declines by mistake, the API retries on another model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      thread: false,
      max_iterations: maxRounds,
      system,
      tools: chatTools,
      messages,
    });
    for await (const message of runner) {
      for (const block of message.content) {
        if (block.type === "tool_use") toolCalls.push({ name: block.name, input: block.input });
      }
    }
    response = await runner.done();
  } catch (error) {
    throw toHttpError(error);
  }

  if (response.stop_reason === "refusal") throw new HttpError(422, "AI declined this request");
  return {
    text: response.content.map((block) => (block.type === "text" ? block.text : "")).join(""),
    /** true = the answer was cut at the token limit. */
    truncated: response.stop_reason === "max_tokens",
    /** Data the answer is based on: which tools ran, with which arguments. */
    toolCalls,
    model: response.model,
    /** Tokens of the final Claude call (tool rounds before it are not counted here). */
    usage: {
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
    },
  };
};

/** One Claude call whose answer must match a JSON schema (structured outputs). */
export const generateJson = async <T>({
  system,
  prompt,
  schema,
  effort = "low",
}: {
  system: string;
  prompt: string;
  schema: Record<string, unknown>;
  effort?: GenerateOptions["effort"];
}): Promise<T> => {
  let response: Anthropic.Beta.BetaMessage;
  try {
    response = await getAiClient().beta.messages.create({
      model: AI_MODEL,
      max_tokens: MAX_TOKENS,
      output_config: { effort, format: { type: "json_schema", schema } },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system,
      messages: [{ role: "user", content: prompt }],
    });
  } catch (error) {
    throw toHttpError(error);
  }
  if (response.stop_reason === "refusal") throw new HttpError(422, "AI declined this request");
  if (response.stop_reason === "max_tokens") throw new HttpError(502, "AI answer was cut off");
  const text = response.content.map((block) => (block.type === "text" ? block.text : "")).join("");
  return JSON.parse(text) as T;
};

export const chat = (messages: ChatMessage[]) => {
  if (messages[0]?.role !== "user" || messages.at(-1)?.role !== "user") {
    throw badRequest("The first and last messages must come from the user");
  }
  return runWithTools({ system: CHAT_SYSTEM, messages });
};
