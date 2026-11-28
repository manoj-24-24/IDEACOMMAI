import { z } from "zod";

import { missingOrWrongType } from "./schema-errors";

/**
 * Schema validation for the message generation engine.
 *
 * The request is validated before any model call, and the model's JSON is
 * validated again. A malformed response is an error, never rendered.
 */

export const MAX_GENERATION_TRANSCRIPT_CHARS = 20_000;

const textList = z.array(z.string()).default([]);

export const generateRequestSchema = z.object({
  transcript: z
    .string({
      error: missingOrWrongType(
        "Send the transcript to generate a communication.",
        "The transcript must be text.",
      ),
    })
    .trim()
    .min(3, "The transcript is too short to generate a communication.")
    .max(
      MAX_GENERATION_TRANSCRIPT_CHARS,
      "The transcript is too long. Keep it under 20,000 characters.",
    ),
  main_idea: z
    .string({
      error: missingOrWrongType("Send the extracted main idea.", "The main idea must be text."),
    })
    .trim()
    .min(1, "The extracted main idea is required."),
  highlighted_keywords: textList,
  key_points: textList,
  supporting_details: textList,
  purpose: z.enum(
    [
      "explain",
      "inform",
      "request",
      "convince",
      "teach",
      "propose",
      "solve-a-problem",
      "give-feedback",
    ],
    { error: "Choose a communication purpose." },
  ),
  audience: z.enum(
    [
      "friend",
      "student",
      "teacher",
      "manager",
      "employee",
      "customer",
      "business-partner",
      "general-audience",
      "other",
    ],
    { error: "Choose a target audience." },
  ),
  tone: z.enum(
    [
      "simple",
      "professional",
      "friendly",
      "persuasive",
      "technical",
      "confident",
      "empathetic",
    ],
    { error: "Choose a communication tone." },
  ),
  format: z.enum(
    [
      "email",
      "whatsapp",
      "short-message",
      "detailed-explanation",
      "summary",
      "presentation-outline",
      "speech",
      "report",
    ],
    { error: "Choose an output format." },
  ),
  custom_instructions: z.string().max(800, "Custom instructions are too long.").optional().default(""),
});

export type ValidatedGenerateRequest = z.infer<typeof generateRequestSchema>;

export const generationResponseSchema = z.object({
  title: z.string().trim().min(1, "The generated title was empty."),
  generated_message: z.string().trim().min(1, "The generated message was empty."),
  key_takeaways: textList,
  suggested_next_action: z.string().default(""),
  clarification_needed: z.boolean().default(false),
});

export type ValidatedGeneration = z.infer<typeof generationResponseSchema>;
