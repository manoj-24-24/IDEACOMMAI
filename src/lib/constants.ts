import type {
  CommunicationFormat,
  CommunicationPurpose,
  CommunicationRequirements,
  CommunicationTone,
  TargetAudience,
} from "@/types";

export interface RequirementOption<T extends string> {
  value: T;
  label: string;
  hint: string;
}

export const PURPOSE_OPTIONS: ReadonlyArray<RequirementOption<CommunicationPurpose>> = [
  { value: "explain", label: "Explain", hint: "Make the idea clear" },
  { value: "inform", label: "Inform", hint: "Share facts and status" },
  { value: "request", label: "Request", hint: "Ask for something specific" },
  { value: "convince", label: "Convince", hint: "Win them over" },
  { value: "teach", label: "Teach", hint: "Build understanding step by step" },
  { value: "propose", label: "Propose", hint: "Offer it as a proposal" },
  { value: "solve-a-problem", label: "Solve a problem", hint: "Name the issue and the fix" },
  { value: "give-feedback", label: "Give feedback", hint: "Specific and actionable" },
];

export const AUDIENCE_OPTIONS: ReadonlyArray<RequirementOption<TargetAudience>> = [
  { value: "friend", label: "Friend", hint: "Casual and personal" },
  { value: "student", label: "Student", hint: "Clear and instructive" },
  { value: "teacher", label: "Teacher", hint: "Respectful and thoughtful" },
  { value: "manager", label: "Manager", hint: "Outcomes and decisions" },
  { value: "employee", label: "Employee", hint: "Clear and supportive" },
  { value: "customer", label: "Customer", hint: "Benefit-focused and respectful" },
  { value: "business-partner", label: "Business partner", hint: "Collaborative and precise" },
  { value: "general-audience", label: "General audience", hint: "No assumed context" },
  { value: "other", label: "Other", hint: "Describe it in your instructions" },
];

export const TONE_OPTIONS: ReadonlyArray<RequirementOption<CommunicationTone>> = [
  { value: "simple", label: "Simple", hint: "Plain words, short sentences" },
  { value: "professional", label: "Professional", hint: "Polished and composed" },
  { value: "friendly", label: "Friendly", hint: "Warm and conversational" },
  { value: "persuasive", label: "Persuasive", hint: "Confident and compelling" },
  { value: "technical", label: "Technical", hint: "Precise and detailed" },
  { value: "confident", label: "Confident", hint: "Direct and decisive" },
  { value: "empathetic", label: "Empathetic", hint: "Considerate and calm" },
];

export const FORMAT_OPTIONS: ReadonlyArray<RequirementOption<CommunicationFormat>> = [
  { value: "email", label: "Email", hint: "Subject line plus body" },
  { value: "whatsapp", label: "WhatsApp message", hint: "Chat-style and personal" },
  { value: "short-message", label: "Short message", hint: "A few direct sentences" },
  { value: "detailed-explanation", label: "Detailed explanation", hint: "Full, structured depth" },
  { value: "summary", label: "Summary", hint: "Compact recap" },
  { value: "presentation-outline", label: "Presentation outline", hint: "Slides and talking points" },
  { value: "speech", label: "Speech", hint: "Written to be spoken aloud" },
  { value: "report", label: "Report", hint: "Titled sections and findings" },
];

export const EMPTY_REQUIREMENTS: CommunicationRequirements = {
  purpose: null,
  audience: null,
  tone: null,
  format: null,
  customInstructions: "",
};

/**
 * Languages the transcriber accepts as a hint, plus auto-detection.
 *
 * Whisper supports these ISO-639-1 codes; "auto" omits the hint and lets the
 * provider detect the language from the audio. The label doubles as the
 * English language name, because providers report the detected language by
 * name ("hindi") rather than by code.
 */
export const SPEECH_LANGUAGES: ReadonlyArray<{ value: string; label: string }> = [
  { value: "auto", label: "Auto-detect" },
  { value: "en", label: "English" },
  { value: "hi", label: "Hindi" },
  { value: "bn", label: "Bengali" },
  { value: "gu", label: "Gujarati" },
  { value: "kn", label: "Kannada" },
  { value: "ml", label: "Malayalam" },
  { value: "mr", label: "Marathi" },
  { value: "pa", label: "Punjabi" },
  { value: "ta", label: "Tamil" },
  { value: "te", label: "Telugu" },
  { value: "ur", label: "Urdu" },
  { value: "ar", label: "Arabic" },
  { value: "zh", label: "Chinese" },
  { value: "ja", label: "Japanese" },
  { value: "ko", label: "Korean" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "pt", label: "Portuguese" },
  { value: "it", label: "Italian" },
  { value: "ru", label: "Russian" },
  { value: "tr", label: "Turkish" },
  { value: "id", label: "Indonesian" },
  { value: "vi", label: "Vietnamese" },
  { value: "th", label: "Thai" },
];

const SPEECH_LANGUAGE_CODES = new Set(
  SPEECH_LANGUAGES.filter((language) => language.value !== "auto").map(
    (language) => language.value,
  ),
);

/** True for a real transcription language code (never "auto"). */
export function isSupportedSpeechLanguage(value: string): boolean {
  return SPEECH_LANGUAGE_CODES.has(value.toLowerCase());
}

/**
 * Turns a provider-reported language (code or name) into a display label.
 * Unknown values are title-cased rather than dropped.
 */
export function speechLanguageLabel(value: string | null | undefined): string | null {
  if (!value) return null;
  const normalized = value.trim().toLowerCase();
  if (!normalized) return null;

  const match = SPEECH_LANGUAGES.find(
    (language) =>
      language.value === normalized || language.label.toLowerCase() === normalized,
  );
  if (match) return match.value === "auto" ? null : match.label;

  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

/** OpenAI's per-file limit and our upload cap. Shared by client and server. */
export const MAX_AUDIO_BYTES = 25 * 1024 * 1024;

/** Below this size a recording cannot contain meaningful audio. */
export const MIN_AUDIO_BYTES = 512;
