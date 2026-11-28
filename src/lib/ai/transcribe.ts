import "server-only";

import OpenAI, { toFile } from "openai";

import { describeProviderError, getOpenAIClient, isModelNotFoundError } from "@/lib/ai/client";
import { AiServiceError } from "@/lib/ai/errors";
import { ConfigurationError } from "@/lib/env";
import type { Transcript } from "@/types";

/** Maps OpenAI SDK failures onto actionable, user-facing transcription errors. */
function classifyTranscriptionError(error: unknown): AiServiceError {
  if (error instanceof ConfigurationError) {
    return new AiServiceError("NOT_CONFIGURED", error.message);
  }

  if (isModelNotFoundError(error)) {
    // A missing transcription model is a configuration fault, not a bad
    // recording, so report it as such instead of blaming the audio.
    return new AiServiceError("NOT_CONFIGURED", describeProviderError(error).message);
  }

  if (error instanceof OpenAI.APIError) {
    switch (error.status) {
      case 401:
      case 403:
        return new AiServiceError(
          "NOT_CONFIGURED",
          "The AI provider rejected the API key. Check OPENAI_API_KEY and restart the server.",
        );
      case 413:
        return new AiServiceError(
          "INVALID_AUDIO",
          "That recording is too large to transcribe. Keep recordings under 25 MB.",
        );
      case 429:
        return new AiServiceError(
          "RATE_LIMITED",
          "Transcription is rate limited right now. Wait a moment and try again.",
        );
      case 400:
      case 415:
      case 422:
        return new AiServiceError(
          "INVALID_AUDIO",
          "The recording couldn't be read as audio. Try recording again, or type the idea instead.",
        );
      default:
        return new AiServiceError(
          "UPSTREAM_ERROR",
          "The transcription service couldn't process this recording. Please try again.",
        );
    }
  }

  return new AiServiceError(
    "UPSTREAM_ERROR",
    "Transcription failed. Check your connection and try again.",
  );
}

export interface TranscribeOptions {
  /** Spoken-language hint (ISO-639-1). Omitted means auto-detect. */
  language?: string;
}

/**
 * Speech-to-text for an in-memory audio blob, using the official OpenAI SDK.
 *
 * The audio is forwarded to the provider from memory and never written to
 * disk. Neither the audio nor the transcript is logged by this module.
 */
export async function transcribeAudio(
  audio: Blob,
  fileName: string,
  options: TranscribeOptions = {},
): Promise<Transcript> {
  try {
    const { client, config } = getOpenAIClient();

    const buffer = Buffer.from(await audio.arrayBuffer());
    const file = await toFile(buffer, fileName, { type: audio.type || "audio/webm" });

    // verbose_json also reports the detected language, so the UI can show what
    // was recognised instead of assuming it.
    const response = await client.audio.transcriptions.create(
      {
        file,
        model: config.transcribeModel,
        response_format: "verbose_json",
        ...(options.language ? { language: options.language } : {}),
      },
      { timeout: 120_000 },
    );

    const text = typeof response.text === "string" ? response.text.trim() : "";
    if (!text) {
      throw new AiServiceError(
        "INVALID_AUDIO",
        "We couldn't detect any speech in that recording. Check your microphone and try again.",
      );
    }

    const detected =
      typeof response.language === "string" && response.language
        ? response.language
        : options.language;

    return { text, model: config.transcribeModel, language: detected };
  } catch (error) {
    if (error instanceof AiServiceError) throw error;
    throw classifyTranscriptionError(error);
  }
}
