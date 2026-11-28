import { jsonBodyError, jsonError, jsonOk, readJsonBody } from "@/lib/api/http";
import { checkRateLimit, rateLimitHeaders } from "@/lib/api/rate-limit";
import { AiServiceError } from "@/lib/ai/errors";
import { understandTranscript } from "@/lib/ai/understand";
import { understandRequestSchema } from "@/lib/ai/understanding-schema";
import type { UnderstandingResponse } from "@/types";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * POST /api/understand
 * JSON: { transcript: string }
 *
 * Turns an edited transcript into a structured understanding. The request and
 * the model's JSON response are both validated with Zod; nothing is logged or
 * persisted.
 */
export async function POST(request: Request) {
  const limit = checkRateLimit(request, "understand");
  if (!limit.allowed) {
    return jsonError(
      "RATE_LIMITED",
      limit.message ?? "Too many understanding requests. Wait a moment and try again.",
      rateLimitHeaders(limit),
    );
  }

  const body = await readJsonBody(request);
  if (!body.ok) return jsonBodyError(body.reason);

  const parsed = understandRequestSchema.safeParse(body.value);
  if (!parsed.success) {
    return jsonError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Send a transcript to understand.",
    );
  }

  try {
    const understanding: UnderstandingResponse = await understandTranscript(
      parsed.data.transcript,
    );
    return jsonOk(understanding, rateLimitHeaders(limit));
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
    return jsonError("INTERNAL_ERROR", "The idea could not be understood. Please try again.");
  }
}
