import { jsonBodyError, jsonError, jsonOk, readJsonBody } from "@/lib/api/http";
import { checkRateLimit, rateLimitHeaders } from "@/lib/api/rate-limit";
import { generateCommunication } from "@/lib/ai/generate";
import { AiServiceError } from "@/lib/ai/errors";
import { generateRequestSchema } from "@/lib/ai/generation-schema";
import type { GenerationResponse } from "@/types";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * POST /api/generate
 * JSON: {
 *   transcript, main_idea, highlighted_keywords, key_points,
 *   supporting_details, purpose, audience, tone, format, custom_instructions?
 * }
 *
 * Returns a validated title, message, takeaways, next action and a
 * clarification flag. The API key stays on the server.
 */
export async function POST(request: Request) {
  const limit = checkRateLimit(request, "generate");
  if (!limit.allowed) {
    return jsonError(
      "RATE_LIMITED",
      limit.message ?? "Too many generation requests. Wait a moment and try again.",
      rateLimitHeaders(limit),
    );
  }

  const body = await readJsonBody(request);
  if (!body.ok) return jsonBodyError(body.reason);

  const parsed = generateRequestSchema.safeParse(body.value);
  if (!parsed.success) {
    return jsonError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid generation request.",
    );
  }

  try {
    const result: GenerationResponse = await generateCommunication(parsed.data);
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
    return jsonError("INTERNAL_ERROR", "The communication could not be generated.");
  }
}
