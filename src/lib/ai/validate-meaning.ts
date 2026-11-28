import "server-only";

import { describeProviderError, getOpenAIClient } from "@/lib/ai/client";
import { AiServiceError } from "@/lib/ai/errors";
import { parseJsonObject } from "@/lib/ai/json";
import {
  meaningResponseSchema,
  type ValidatedMeaning,
  type ValidatedMeaningRequest,
} from "@/lib/ai/meaning-schema";
import { buildMeaningPrompt } from "@/lib/ai/prompts";
import type { MeaningValidationResponse } from "@/types";

function normalizeList(values: string[], limit = 8): string[] {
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

function normalizeMeaning(data: ValidatedMeaning): MeaningValidationResponse {
  return {
    meaning_preserved: data.meaning_preserved,
    missing_points: normalizeList(data.missing_points),
    added_information: normalizeList(data.added_information),
    meaning_changes: normalizeList(data.meaning_changes),
    warnings: normalizeList(data.warnings),
    overall_assessment: data.overall_assessment.trim(),
  };
}

/**
 * Asks the model whether a generated message preserves the user's original
 * meaning. This is an AI-assisted review, not a correctness guarantee.
 */
export async function validateMeaning(
  input: ValidatedMeaningRequest,
): Promise<MeaningValidationResponse> {
  try {
    const { client, config } = getOpenAIClient();
    const prompt = buildMeaningPrompt(input);

    const completion = await client.chat.completions.create({
      model: config.textModel,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: prompt.system },
        { role: "user", content: prompt.user },
      ],
    });

    const parsed = parseJsonObject(completion.choices[0]?.message?.content);
    const validated = meaningResponseSchema.safeParse(parsed);

    if (!validated.success) {
      throw new AiServiceError(
        "UPSTREAM_ERROR",
        "The meaning check came back incomplete. Please try again.",
      );
    }

    return normalizeMeaning(validated.data);
  } catch (error) {
    if (error instanceof AiServiceError) throw error;
    const described = describeProviderError(error);
    throw new AiServiceError(
      described.isConfigurationError ? "NOT_CONFIGURED" : "UPSTREAM_ERROR",
      described.isConfigurationError
        ? described.message
        : "The meaning check could not be completed. Please try again.",
    );
  }
}
