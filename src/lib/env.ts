/**
 * Server-only access to environment configuration.
 *
 * `server-only` makes an accidental client import a build error, so the API
 * key can never be bundled into browser JavaScript.
 */

import "server-only";

import { MAX_AUDIO_BYTES } from "@/lib/constants";

export class ConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigurationError";
  }
}

export interface AiConfig {
  apiKey: string;
  textModel: string;
  transcribeModel: string;
  /** Optional OpenAI-compatible base URL for a proxy or local test stub. */
  baseUrl?: string;
}

const DEFAULT_TEXT_MODEL = "gpt-4o-mini";
// Current recommended model for recorded audio. whisper-1 and the
// gpt-4o-transcribe family are deprecated (shutdown 26 Feb 2027).
const DEFAULT_TRANSCRIBE_MODEL = "gpt-transcribe";
export const DEFAULT_MAX_AUDIO_BYTES = MAX_AUDIO_BYTES;

/** Reads AI configuration lazily so builds succeed without secrets. */
export function getAiConfig(): AiConfig {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new ConfigurationError(
      "OPENAI_API_KEY is not set. Add it to .env.local and restart the server.",
    );
  }

  return {
    apiKey,
    textModel: process.env.OPENAI_TEXT_MODEL?.trim() || DEFAULT_TEXT_MODEL,
    transcribeModel: process.env.OPENAI_TRANSCRIBE_MODEL?.trim() || DEFAULT_TRANSCRIBE_MODEL,
    baseUrl: process.env.OPENAI_BASE_URL?.trim() || undefined,
  };
}

export function getMaxAudioBytes(): number {
  const raw = Number(process.env.MAX_AUDIO_BYTES);
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_MAX_AUDIO_BYTES;
}

export function isAiConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY?.trim());
}
