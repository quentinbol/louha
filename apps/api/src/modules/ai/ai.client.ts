import Anthropic from "@anthropic-ai/sdk";
import { HttpError } from "../../common/http-error";
import { env } from "../../config/env";

export const AI_MODEL = "claude-sonnet-5-5";

/** Per attempt; the SDK retries once on timeouts, rate limits and server errors. */
const ATTEMPT_TIMEOUT_MS = 60_000;
const MAX_RETRIES = 1;
/** Longest a Claude call can take, retry and backoff included. */
export const AI_MAX_WAIT_SECONDS = (ATTEMPT_TIMEOUT_MS / 1000) * (MAX_RETRIES + 1) + 10;
/** A chat answer can take several Claude calls (tool rounds): give it the longest wait Bun allows. */
export const CHAT_MAX_WAIT_SECONDS = 255;

const client = env.ANTHROPIC_API_KEY
  ? new Anthropic({
      apiKey: env.ANTHROPIC_API_KEY,
      timeout: ATTEMPT_TIMEOUT_MS,
      maxRetries: MAX_RETRIES,
    })
  : null;

export const isAiConfigured = client !== null;

/** Shared Claude client. The API starts without a key: only the /ai routes answer 503. */
export const getAiClient = () => {
  if (!client) throw new HttpError(503, "AI is not configured (ANTHROPIC_API_KEY)");
  return client;
};

/** Maps SDK errors to clean HTTP errors. Details are logged, never sent to the client. */
export const toHttpError = (error: unknown) => {
  if (!(error instanceof Anthropic.APIError)) return error;
  console.error(`Claude API error ${error.status ?? "(network)"}: ${error.message}`);
  if (error instanceof Anthropic.RateLimitError) {
    return new HttpError(503, "AI is busy, try again in a moment");
  }
  if (error instanceof Anthropic.APIConnectionTimeoutError) {
    return new HttpError(504, "AI took too long to answer");
  }
  return new HttpError(502, "AI request failed");
};
