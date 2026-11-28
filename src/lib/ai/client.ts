import "server-only";

import OpenAI from "openai";

import { ConfigurationError, getAiConfig, type AiConfig } from "@/lib/env";

let cached: { client: OpenAI; config: AiConfig } | null = null;

/**
 * Returns a shared OpenAI client. Server-only: the key is read from the
 * environment and never sent to the browser.
 */
export function getOpenAIClient(): { client: OpenAI; config: AiConfig } {
  if (cached) return cached;

  const config = getAiConfig();
  cached = {
    client: new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseUrl,
      maxRetries: 1,
      timeout: 60_000,
    }),
    config,
  };

  return cached;
}

const NOT_CONFIGURED_MESSAGE =
  "The AI provider rejected the model name in your configuration. Check OPENAI_TEXT_MODEL and OPENAI_TRANSCRIBE_MODEL in .env.local, then restart the server.";

/** Normalizes unknown provider errors into a safe, user-facing message. */
export function describeProviderError(error: unknown): {
  isConfigurationError: boolean;
  message: string;
} {
  if (error instanceof ConfigurationError) {
    return { isConfigurationError: true, message: error.message };
  }

  const status = providerErrorStatus(error);

  if (status === 401 || status === 403) {
    return {
      isConfigurationError: true,
      message: "The AI provider rejected the API key. Check OPENAI_API_KEY and restart the server.",
    };
  }
  if (isModelNotFoundError(error)) {
    return { isConfigurationError: true, message: NOT_CONFIGURED_MESSAGE };
  }
  if (status === 429) {
    return {
      isConfigurationError: false,
      message: "The AI service is rate limited right now. Try again shortly.",
    };
  }

  return {
    isConfigurationError: false,
    message: "The AI service could not complete the request.",
  };
}

/** Reads the HTTP status off any provider-shaped error, if there is one. */
export function providerErrorStatus(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null || !("status" in error)) return undefined;
  const status = Number((error as { status?: unknown }).status);
  return Number.isFinite(status) ? status : undefined;
}

/**
 * True when the provider rejected the configured model name. This is an
 * operator mistake (wrong model id for the provider), not a transient failure,
 * so it must never be reported as "try again".
 */
export function isModelNotFoundError(error: unknown): boolean {
  if (providerErrorStatus(error) === 404) return true;
  if (typeof error !== "object" || error === null) return false;
  const code = (error as { code?: unknown }).code;
  return code === "model_not_found" || code === "model_decommissioned";
}
