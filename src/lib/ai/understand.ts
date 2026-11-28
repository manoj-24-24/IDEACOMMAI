import "server-only";

import {
  describeProviderError,
  getOpenAIClient,
  isModelNotFoundError,
  providerErrorStatus,
} from "@/lib/ai/client";
import { AiServiceError } from "@/lib/ai/errors";
import { parseJsonObject } from "@/lib/ai/json";
import { ConfigurationError } from "@/lib/env";
import { buildUnderstandPrompt } from "@/lib/ai/prompts";
import {
  understandingResponseSchema,
  type ValidatedUnderstanding,
} from "@/lib/ai/understanding-schema";
import type { UnderstandingResponse } from "@/types";

/** Trims, de-duplicates and caps a list of model-provided strings. */
function normalizeList(values: string[], limit = 12): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of values) {
    const value = raw.trim();
    if (!value) continue;

    const key = value.toLowerCase();
    if (seen.has(key)) continue;

    seen.add(key);
    result.push(value);
    if (result.length >= limit) break;
  }

  return result;
}

function normalizeUnderstanding(data: ValidatedUnderstanding): UnderstandingResponse {
  return {
    main_idea: data.main_idea.trim(),
    intent: data.intent.trim(),
    highlighted_keywords: normalizeList(data.highlighted_keywords, 10),
    key_points: normalizeList(data.key_points),
    supporting_details: normalizeList(data.supporting_details),
    problems: normalizeList(data.problems),
    proposed_solutions: normalizeList(data.proposed_solutions),
    requirements: normalizeList(data.requirements),
    desired_outcome: data.desired_outcome.trim(),
    missing_information: normalizeList(data.missing_information),
    clarification_questions: normalizeList(data.clarification_questions),
  };
}

/**
 * Turns an edited transcript into a validated, structured understanding.
 *
 * The transcript is used verbatim; the model is instructed not to invent
 * facts, and the response never passes through without schema validation.
 * Nothing is logged or persisted here.
 */
export async function understandTranscript(transcript: string): Promise<UnderstandingResponse> {
  try {
    const { client, config } = getOpenAIClient();
    const prompt = buildUnderstandPrompt(transcript);

    const completion = await client.chat.completions.create(
      {
        model: config.textModel,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: prompt.system },
          { role: "user", content: prompt.user },
        ],
      },
      { timeout: 60_000 },
    );

    const parsed = parseJsonObject(completion.choices[0]?.message?.content);
    const validated = understandingResponseSchema.safeParse(parsed);

    if (!validated.success) {
      throw new AiServiceError(
        "UPSTREAM_ERROR",
        "The understanding came back incomplete. Please try again.",
      );
    }

    return normalizeUnderstanding(validated.data);
  } catch (error) {
    if (error instanceof AiServiceError) throw error;

    if (error instanceof ConfigurationError) {
      throw new AiServiceError("NOT_CONFIGURED", error.message);
    }

    const status = providerErrorStatus(error);

    if (status === 401 || status === 403 || isModelNotFoundError(error)) {
      throw new AiServiceError("NOT_CONFIGURED", describeProviderError(error).message);
    }
    if (status === 429) {
      throw new AiServiceError(
        "RATE_LIMITED",
        "Understanding is rate limited right now. Wait a moment and try again.",
      );
    }

    throw new AiServiceError(
      "UPSTREAM_ERROR",
      "The idea couldn't be understood right now. Please try again.",
    );
  }
}
