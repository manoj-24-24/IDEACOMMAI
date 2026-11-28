import { z } from "zod";

import { missingOrWrongType } from "./schema-errors";

/**
 * Schema validation for the understanding engine.
 *
 * The input is validated before any model call. The model's JSON response is
 * validated again with Zod; a malformed response is an error, never rendered.
 */

export const MAX_TRANSCRIPT_CHARS = 20_000;

export const understandRequestSchema = z.object({
  transcript: z
    .string({
      error: missingOrWrongType("Send the transcript to understand.", "The transcript must be text."),
    })
    .trim()
    .min(3, "The transcript is too short to understand.")
    .max(MAX_TRANSCRIPT_CHARS, "The transcript is too long. Keep it under 20,000 characters."),
});

const textList = z.array(z.string()).default([]);

export const understandingResponseSchema = z.object({
  main_idea: z.string().trim().min(1),
  intent: z.string().default(""),
  highlighted_keywords: textList,
  key_points: textList,
  supporting_details: textList,
  problems: textList,
  proposed_solutions: textList,
  requirements: textList,
  desired_outcome: z.string().default(""),
  missing_information: textList,
  clarification_questions: textList,
});

export type ValidatedUnderstanding = z.infer<typeof understandingResponseSchema>;
