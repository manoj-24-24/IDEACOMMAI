import "server-only";

import { describeProviderError, getOpenAIClient } from "@/lib/ai/client";
import { AiServiceError } from "@/lib/ai/errors";
import {
  generationResponseSchema,
  type ValidatedGenerateRequest,
  type ValidatedGeneration,
} from "@/lib/ai/generation-schema";
import { parseJsonObject } from "@/lib/ai/json";
import { buildGeneratePrompt } from "@/lib/ai/prompts";
import type { GenerationResponse } from "@/types";

/** Counts words without relying on locale-specific splitting quirks. */
export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function normalizeList(values: string[], limit = 6): string[] {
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

function normalizeGeneration(data: ValidatedGeneration): GenerationResponse {
  return {
    title: data.title.trim(),
    generated_message: data.generated_message.trim(),
    key_takeaways: normalizeList(data.key_takeaways),
    suggested_next_action: data.suggested_next_action.trim(),
    clarification_needed: data.clarification_needed,
  };
}

/**
 * Builds the final communication from the original transcript, the extracted
 * idea fields and every selected requirement. The response is schema-validated.
 */
export async function generateCommunication(
  input: ValidatedGenerateRequest,
): Promise<GenerationResponse> {
  try {
    const { client, config } = getOpenAIClient();
    const prompt = buildGeneratePrompt(input);

    const completion = await client.chat.completions.create({
      model: config.textModel,
      temperature: 0.6,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: prompt.system },
        { role: "user", content: prompt.user },
      ],
    });

    const parsed = parseJsonObject(completion.choices[0]?.message?.content);
    const validated = generationResponseSchema.safeParse(parsed);

    if (!validated.success) {
      throw new AiServiceError(
        "UPSTREAM_ERROR",
        "The communication came back incomplete. Please try again.",
      );
    }

    return normalizeGeneration(validated.data);
  } catch (error) {
    if (error instanceof AiServiceError) throw error;
    const described = describeProviderError(error);
    throw new AiServiceError(
      described.isConfigurationError ? "NOT_CONFIGURED" : "UPSTREAM_ERROR",
      described.isConfigurationError
        ? described.message
        : "The communication could not be generated. Please try again.",
    );
  }
}
