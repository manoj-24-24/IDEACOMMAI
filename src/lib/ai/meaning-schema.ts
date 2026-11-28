import { z } from "zod";

import { missingOrWrongType } from "./schema-errors";

/**
 * Validation for the Meaning Protection endpoint.
 *
 * The request is checked before any model call, and the model's audit is
 * checked again before it reaches the browser.
 */

export const MAX_MEANING_TRANSCRIPT_CHARS = 20_000;
export const MAX_MEANING_MESSAGE_CHARS = 20_000;

const textList = z.array(z.string()).default([]);

export const meaningRequestSchema = z.object({
  transcript: z
    .string({
      error: missingOrWrongType(
        "Send the original transcript to check meaning.",
        "The transcript must be text.",
      ),
    })
    .trim()
    .min(3, "The transcript is too short to check meaning.")
    .max(
      MAX_MEANING_TRANSCRIPT_CHARS,
      "The transcript is too long. Keep it under 20,000 characters.",
    ),
  main_idea: z
    .string({
      error: missingOrWrongType("Send the extracted main idea.", "The main idea must be text."),
    })
    .trim()
    .min(1, "The extracted main idea is required."),
  key_points: textList,
  generated_message: z
    .string({
      error: missingOrWrongType(
        "Send the generated message to check.",
        "The generated message must be text.",
      ),
    })
    .trim()
    .min(1, "The generated message is empty.")
    .max(
      MAX_MEANING_MESSAGE_CHARS,
      "The generated message is too long. Keep it under 20,000 characters.",
    ),
});

export type ValidatedMeaningRequest = z.infer<typeof meaningRequestSchema>;

export const meaningResponseSchema = z.object({
  meaning_preserved: z.boolean({
    error: "The meaning check did not return a preservation status.",
  }),
  missing_points: textList,
  added_information: textList,
  meaning_changes: textList,
  warnings: textList,
  overall_assessment: z.string().default(""),
});

export type ValidatedMeaning = z.infer<typeof meaningResponseSchema>;
