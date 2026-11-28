import type { IdeaUnderstanding, UnderstandingResponse } from "@/types";

/** Empty state used when a session has no understanding yet. */
export const EMPTY_UNDERSTANDING: IdeaUnderstanding = {
  mainIdea: "",
  intent: "",
  highlightedKeywords: [],
  keyPoints: [],
  supportingDetails: [],
  problems: [],
  proposedSolutions: [],
  requirements: [],
  desiredOutcome: "",
  missingInformation: [],
  clarificationQuestions: [],
};

/** Maps the snake_case API contract onto the app's camelCase domain type. */
export function understandingFromResponse(response: UnderstandingResponse): IdeaUnderstanding {
  return {
    mainIdea: response.main_idea,
    intent: response.intent,
    highlightedKeywords: response.highlighted_keywords,
    keyPoints: response.key_points,
    supportingDetails: response.supporting_details,
    problems: response.problems,
    proposedSolutions: response.proposed_solutions,
    requirements: response.requirements,
    desiredOutcome: response.desired_outcome,
    missingInformation: response.missing_information,
    clarificationQuestions: response.clarification_questions,
  };
}
