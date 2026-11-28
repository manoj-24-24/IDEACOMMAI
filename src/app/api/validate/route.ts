import { jsonBodyError, jsonError, jsonOk, readJsonBody } from "@/lib/api/http";
import { checkRateLimit, rateLimitHeaders } from "@/lib/api/rate-limit";
import { AiServiceError } from "@/lib/ai/errors";
import { meaningRequestSchema } from "@/lib/ai/meaning-schema";
import { validateMeaning } from "@/lib/ai/validate-meaning";
import type { MeaningValidationResponse } from "@/types";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * POST /api/validate
 * JSON: { transcript, main_idea, key_points, generated_message }
 *
 * AI-assisted Meaning Protection check: reports missing points, unsupported
 * additions, meaning changes and suggested corrections. It never edits the
 * message and does not certify correctness.
 */
export async function POST(request: Request) {
  const limit = checkRateLimit(request, "validate");
  if (!limit.allowed) {
    return jsonError(
      "RATE_LIMITED",
      limit.message ?? "Too many meaning checks. Wait a moment and try again.",
      rateLimitHeaders(limit),
    );
  }

  const body = await readJsonBody(request);
  if (!body.ok) return jsonBodyError(body.reason);

  const parsed = meaningRequestSchema.safeParse(body.value);
  if (!parsed.success) {
    return jsonError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid meaning validation request.",
    );
  }

  try {
    const result: MeaningValidationResponse = await validateMeaning(parsed.data);
    return jsonOk(result, rateLimitHeaders(limit));
  } catch (error) {
    if (error instanceof AiServiceError) {
      switch (error.code) {
        case "NOT_CONFIGURED":
          return jsonError("NOT_CONFIGURED", error.message);
        case "RATE_LIMITED":
          return jsonError("RATE_LIMITED", error.message);
        default:
          return jsonError("UPSTREAM_ERROR", error.message);
      }
    }
    return jsonError("INTERNAL_ERROR", "The meaning check could not be completed.");
  }
}
