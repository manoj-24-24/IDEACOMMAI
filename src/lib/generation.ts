import type { GeneratedCommunication, GenerationResponse } from "@/types";

/** Maps the snake_case API contract onto the app's camelCase domain type. */
export function generationFromResponse(
  response: GenerationResponse,
  context: Pick<GeneratedCommunication, "purpose" | "audience" | "tone" | "format">,
): GeneratedCommunication {
  return {
    title: response.title,
    message: response.generated_message,
    keyTakeaways: response.key_takeaways,
    suggestedNextAction: response.suggested_next_action,
    clarificationNeeded: response.clarification_needed,
    purpose: context.purpose,
    audience: context.audience,
    tone: context.tone,
    format: context.format,
  };
}
