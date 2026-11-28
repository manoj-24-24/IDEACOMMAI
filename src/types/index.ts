/**
 * Shared domain types for IdeaComm AI.
 *
 * These types are the contract between the browser, the API routes and the
 * AI services. They contain no runtime dependencies so they can be imported
 * from both client and server code.
 */

export type CommunicationPurpose =
  | "explain"
  | "inform"
  | "request"
  | "convince"
  | "teach"
  | "propose"
  | "solve-a-problem"
  | "give-feedback";

export type TargetAudience =
  | "friend"
  | "student"
  | "teacher"
  | "manager"
  | "employee"
  | "customer"
  | "business-partner"
  | "general-audience"
  | "other";

export type CommunicationTone =
  | "simple"
  | "professional"
  | "friendly"
  | "persuasive"
  | "technical"
  | "confident"
  | "empathetic";

export type CommunicationFormat =
  | "email"
  | "whatsapp"
  | "short-message"
  | "detailed-explanation"
  | "summary"
  | "presentation-outline"
  | "speech"
  | "report";

/** The four choices plus free-form instructions that shape generation. */
export interface CommunicationRequirements {
  purpose: CommunicationPurpose | null;
  audience: TargetAudience | null;
  tone: CommunicationTone | null;
  format: CommunicationFormat | null;
  customInstructions: string;
}

export type RecorderStatus = "idle" | "requesting" | "recording" | "stopped" | "error";

/** A recording that only lives in memory for the current session. */
export interface AudioClip {
  blob: Blob;
  /** Object URL for in-browser playback. Revoke when discarded. */
  url: string;
  mimeType: string;
  durationMs: number;
  sizeBytes: number;
  fileName: string;
}

/** Result of speech-to-text. */
export interface Transcript {
  text: string;
  model: string;
  /** Language the provider detected or was told, as a code or English name. */
  language?: string;
}

/* -------------------------------------------------------------------------- */
/* Understanding                                                              */
/* -------------------------------------------------------------------------- */

/** Structured understanding used by the app (camelCase). */
export interface IdeaUnderstanding {
  mainIdea: string;
  intent: string;
  highlightedKeywords: string[];
  keyPoints: string[];
  supportingDetails: string[];
  problems: string[];
  proposedSolutions: string[];
  requirements: string[];
  desiredOutcome: string;
  missingInformation: string[];
  clarificationQuestions: string[];
}

/**
 * Exact JSON body returned by POST /api/understand.
 * Snake_case is part of the public endpoint contract.
 */
export interface UnderstandingResponse {
  main_idea: string;
  intent: string;
  highlighted_keywords: string[];
  key_points: string[];
  supporting_details: string[];
  problems: string[];
  proposed_solutions: string[];
  requirements: string[];
  desired_outcome: string;
  missing_information: string[];
  clarification_questions: string[];
}

/* -------------------------------------------------------------------------- */
/* Communication                                                              */
/* -------------------------------------------------------------------------- */

/** A generated communication the user can edit, copy or regenerate. */
export interface GeneratedCommunication {
  title: string;
  message: string;
  keyTakeaways: string[];
  suggestedNextAction: string;
  clarificationNeeded: boolean;
  /** Requirements used for this generation, kept so later edits stay labelled. */
  purpose: CommunicationPurpose;
  audience: TargetAudience;
  tone: CommunicationTone;
  format: CommunicationFormat;
}

/** Exact JSON body returned by POST /api/generate. */
export interface GenerationResponse {
  title: string;
  generated_message: string;
  key_takeaways: string[];
  suggested_next_action: string;
  clarification_needed: boolean;
}

/* -------------------------------------------------------------------------- */
/* Meaning protection                                                         */
/* -------------------------------------------------------------------------- */

/** Exact JSON body returned by POST /api/validate. */
export interface MeaningValidationResponse {
  meaning_preserved: boolean;
  missing_points: string[];
  added_information: string[];
  meaning_changes: string[];
  warnings: string[];
  overall_assessment: string;
}

/** An AI-assisted meaning check, stored with the result it reviewed. */
export interface MeaningCheck {
  meaningPreserved: boolean;
  missingPoints: string[];
  addedInformation: string[];
  meaningChanges: string[];
  warnings: string[];
  overallAssessment: string;
  /** Title and message that were checked, used to detect later edits. */
  checkedText: string;
  /** Transcript the check compared against. */
  checkedTranscript: string;
  /** Key points the check compared against. */
  checkedKeyPoints: string[];
  checkedAt: number;
}

/** Exact JSON body accepted by POST /api/validate. */
export interface MeaningValidationPayload {
  transcript: string;
  main_idea: string;
  key_points: string[];
  generated_message: string;
}

/* -------------------------------------------------------------------------- */
/* API transport                                                              */
/* -------------------------------------------------------------------------- */

/** Standard shape for API failures. */
export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
  };
}

export type ApiErrorCode =
  | "BAD_REQUEST"
  | "UNSUPPORTED_MEDIA_TYPE"
  | "PAYLOAD_TOO_LARGE"
  | "UNPROCESSABLE"
  | "RATE_LIMITED"
  | "NOT_CONFIGURED"
  | "UPSTREAM_ERROR"
  | "INTERNAL_ERROR";

/**
 * Exact JSON body accepted by POST /api/generate: the original transcript,
 * the extracted idea fields and the user's selected requirements.
 */
export interface GeneratePayload {
  transcript: string;
  main_idea: string;
  highlighted_keywords: string[];
  key_points: string[];
  supporting_details: string[];
  purpose: CommunicationPurpose;
  audience: TargetAudience;
  tone: CommunicationTone;
  format: CommunicationFormat;
  custom_instructions?: string;
}

/* -------------------------------------------------------------------------- */
/* Session-only dashboard state                                               */
/* -------------------------------------------------------------------------- */

export type IdeaSource = "recording" | "typed";

/**
 * One idea in the current browser session. Never persisted: it lives in React
 * state and disappears when the page is refreshed.
 */
export interface IdeaSession {
  id: string;
  createdAt: number;
  title: string | null;
  transcript: string;
  /** Model that produced the transcript, when it came from speech-to-text. */
  transcriptModel: string | null;
  /** Language reported by the transcriber, when it came from speech-to-text. */
  transcriptLanguage: string | null;
  /** Structured understanding, or null until the user runs it. */
  understanding: IdeaUnderstanding | null;
  /** Transcript text the understanding was produced from. */
  understandingSource: string | null;
  /** Communication requirements, stored in React state only. */
  requirements: CommunicationRequirements;
  /** Generated result, or null until the user generates it. */
  result: GeneratedCommunication | null;
  /** AI-assisted meaning check for the current result, when one was run. */
  meaningCheck: MeaningCheck | null;
  source: IdeaSource;
  hasRecording: boolean;
}

export type WorkflowStep = "record" | "transcript" | "understand" | "preferences" | "message";

export type StepStatus = "complete" | "ready" | "locked";
