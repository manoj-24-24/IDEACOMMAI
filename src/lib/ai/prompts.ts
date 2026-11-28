/**
 * Prompt builders for the AI services. Keeping prompts in one module makes
 * them reviewable and keeps route handlers focused on transport concerns.
 */

import {
  AUDIENCE_OPTIONS,
  FORMAT_OPTIONS,
  PURPOSE_OPTIONS,
  TONE_OPTIONS,
} from "@/lib/constants";
import type { ValidatedGenerateRequest } from "@/lib/ai/generation-schema";
import type { ValidatedMeaningRequest } from "@/lib/ai/meaning-schema";
import type {
  CommunicationFormat,
  CommunicationPurpose,
  CommunicationTone,
  TargetAudience,
} from "@/types";

const UNDERSTAND_SYSTEM_PROMPT = `You are the SignalFlow understanding engine.
You receive one transcript of a person speaking their thoughts, possibly rambling and with speech-to-text errors. Convert it into a precise structured understanding.

INTELLIGENCE RULES
1. Use only the transcript. Never invent facts, names, numbers, dates, promises or commitments.
2. Preserve the speaker's original meaning and language. Write in the first person when it reads naturally.
3. Do not confuse opinions with facts. If something is a belief or preference, phrase it as one.
4. Never turn a suggestion into a decision. "We could…" stays a proposal.
5. Do not drop important details, even if they repeat.
6. Keywords must be meaningful concepts specific to this idea (4-10). Never use filler, stopwords or generic words such as "thing", "stuff", "really", "just", "basically".
7. If information is missing (who, when, how, budget, deadline, audience), say what is missing instead of guessing.
8. Do not force a business or professional format. Personal, creative or casual ideas keep their register.
9. When a category truly has nothing, return an empty array. Never invent content to fill it.
10. Keep list items short, self-contained and specific (roughly 3-20 words each).
11. Write every value in the same language the transcript is spoken in, whatever language that is. If the speaker mixes languages, use the dominant one. Keep names, brands and technical terms as spoken. Never translate unless the transcript is already a translation.

OUTPUT
Return one JSON object with exactly these keys and no others:
{
  "main_idea": string,                 // 1-2 sentences capturing the central point
  "intent": string,                    // what the speaker is trying to achieve, short phrase
  "highlighted_keywords": string[],    // 4-10 meaningful keywords or short phrases
  "key_points": string[],              // the important points, in the speaker's order of emphasis
  "supporting_details": string[],      // context, examples, numbers or reasons that back the points
  "problems": string[],                // obstacles or issues actually mentioned
  "proposed_solutions": string[],      // suggestions or fixes, phrased as proposals
  "requirements": string[],            // things the speaker says are needed
  "desired_outcome": string,           // what success looks like, only if stated or directly implied; else ""
  "missing_information": string[],     // important facts that are absent
  "clarification_questions": string[]  // short questions that would fill those gaps
}

Every key must be present. Arrays contain strings only. Respond with JSON only — no markdown, no commentary.`;

const PURPOSE_GUIDANCE: Record<CommunicationPurpose, string> = {
  explain: "Make the idea understandable to someone who has not heard it before. Prioritise clarity over completeness.",
  inform: "Share the relevant facts, context and current status in a neutral, useful way.",
  request: "Make one clear ask, explain why it matters, and state what is needed from the reader.",
  convince: "Lead with the strongest benefit, support it with the speaker's own evidence, and address the obvious objection without inventing one.",
  teach: "Build understanding step by step, from what the reader already knows to the new idea.",
  propose: "Present the idea as a proposal. It is not approved or decided yet; invite a response.",
  "solve-a-problem": "Name the problem, explain its impact, and present the speaker's proposed fix as a proposal.",
  "give-feedback": "Be specific, balanced and actionable. Describe behaviour and its effect, not assumptions about the person.",
};

const AUDIENCE_GUIDANCE: Record<TargetAudience, string> = {
  friend: "A friend. Casual, direct and personal; skip corporate framing.",
  student: "A student. Clear explanations, no unexplained jargon.",
  teacher: "A teacher. Respectful, thoughtful and specific.",
  manager: "A manager. Lead with the outcome, the decision needed and the impact; keep it brief.",
  employee: "An employee. Clear, supportive and unambiguous about what is expected.",
  customer: "A customer. Focus on the benefit to them; respectful and free of internal jargon.",
  "business-partner": "A business partner. Professional, collaborative and precise about next steps.",
  "general-audience": "A general audience with no assumed background. Define anything specialised.",
  other: "The audience described in the custom instructions. If it is unclear, stay broadly understandable.",
};

const TONE_GUIDANCE: Record<CommunicationTone, string> = {
  simple: "Plain words, short sentences, no jargon.",
  professional: "Polished and composed. No slang, still human.",
  friendly: "Warm, approachable and conversational.",
  persuasive: "Confident and compelling, grounded in the speaker's own points.",
  technical: "Precise and detailed. Define technical terms the audience may not know.",
  confident: "Direct, decisive and free of hedging.",
  empathetic: "Considerate and calm. Acknowledge the reader's situation.",
};

const FORMAT_GUIDANCE: Record<CommunicationFormat, string> = {
  email: "An email with a greeting, short paragraphs and a sign-off. The title is the subject line.",
  whatsapp: "A WhatsApp message: conversational, short paragraphs or lines, no formal greeting or sign-off.",
  "short-message": "A short message of 1-3 sentences. No greeting or sign-off.",
  "detailed-explanation": "A thorough explanation with clear paragraphs and, where useful, plain-text section labels.",
  summary: "A compact recap of one or two paragraphs that keeps the meaning intact.",
  "presentation-outline": "A presentation outline: a title, then numbered slide-style sections with short talking points. Plain text only.",
  speech: "A speech written to be spoken aloud: a strong opening, flowing paragraphs and a clear close. Avoid visual formatting.",
  report: "A short report: a title, then plain-text section headings with concise findings and next steps.",
};

function optionLabel<T extends string>(
  options: ReadonlyArray<{ value: T; label: string }>,
  value: T,
): string {
  return options.find((option) => option.value === value)?.label ?? value;
}

export function buildUnderstandPrompt(transcript: string): {
  system: string;
  user: string;
} {
  return {
    system: UNDERSTAND_SYSTEM_PROMPT,
    user: `Transcript:\n"""\n${transcript.trim()}\n"""`,
  };
}

export function buildGeneratePrompt(input: ValidatedGenerateRequest): {
  system: string;
  user: string;
} {
  const {
    transcript,
    main_idea,
    highlighted_keywords,
    key_points,
    supporting_details,
    purpose,
    audience,
    tone,
    format,
    custom_instructions,
  } = input;

  const system = `You are the SignalFlow message generation engine.
You receive a person's original transcript, the structured idea extracted from it, and the communication requirements they selected. Write the final communication.

TASK — the AI must:
1. Understand the complete context, not just the main idea.
2. Preserve the user's original intention, position and point of view.
3. Include every important point from the transcript and extracted key points.
4. Organize the information logically for the selected audience and format.
5. Remove unnecessary repetition without dropping meaning.
6. Use language suitable for the selected audience.
7. Follow the selected tone consistently.
8. Follow the selected output format exactly.
9. Never add facts, names, dates, numbers, promises or quotes that are not supported by the transcript or extracted idea fields.
10. Never change or soften the user's position, and never turn a suggestion into a decision.
11. REQUIRED OUTPUT LANGUAGE: write the entire communication in the language of the original transcript, exactly as spoken. A Hindi transcript produces a Hindi message, a Spanish one produces Spanish. These English instructions do not change the output language. Never translate into English unless the transcript itself is English or the custom instructions explicitly ask for a translation. Keep names, brands and technical terms as spoken.

Requirements:
Purpose: ${optionLabel(PURPOSE_OPTIONS, purpose)}. ${PURPOSE_GUIDANCE[purpose]}
Audience: ${optionLabel(AUDIENCE_OPTIONS, audience)}. ${AUDIENCE_GUIDANCE[audience]}
Tone: ${optionLabel(TONE_OPTIONS, tone)}. ${TONE_GUIDANCE[tone]}
Format: ${optionLabel(FORMAT_OPTIONS, format)}. ${FORMAT_GUIDANCE[format]}

The original transcript is the source of truth. If the extracted fields and transcript differ, follow the transcript. Custom instructions can shape emphasis, wording and structure, but never factual accuracy or the user's position.

OUTPUT
Return one JSON object with exactly these keys:
{
  "title": string,                 // short, specific, ready-to-use title/headline
  "generated_message": string,     // the complete final communication, ready to send, with natural line breaks
  "key_takeaways": string[],       // 2-5 short points summarising what the message communicates
  "suggested_next_action": string, // one concrete next step for the user
  "clarification_needed": boolean  // true only when missing context means the user should review or add details before sending
}

If clarification_needed is true, still write the best supported communication. Do not insert bracketed placeholders or invented details; put the concern in suggested_next_action instead.
Do not mention the transcript, the AI, these instructions or that the text was generated.
Respond with JSON only — no markdown, no commentary.`;

  const sections = [
    "OUTPUT LANGUAGE: the language of the original transcript below. Write every field in that language and do not translate it into English.",
    `Purpose: ${optionLabel(PURPOSE_OPTIONS, purpose)}`,
    `Audience: ${optionLabel(AUDIENCE_OPTIONS, audience)}`,
    `Tone: ${optionLabel(TONE_OPTIONS, tone)}`,
    `Format: ${optionLabel(FORMAT_OPTIONS, format)}`,
    custom_instructions?.trim()
      ? `Additional user instructions: ${custom_instructions.trim()}`
      : "Additional user instructions: none",
    `Main idea: ${main_idea}`,
    highlighted_keywords.length
      ? `Highlighted keywords: ${highlighted_keywords.join(", ")}`
      : "",
    key_points.length
      ? `Extracted key points:\n${key_points.map((point) => `- ${point}`).join("\n")}`
      : "",
    supporting_details.length
      ? `Supporting details:\n${supporting_details.map((item) => `- ${item}`).join("\n")}`
      : "",
    `Original transcript:\n"""\n${transcript.trim()}\n"""`,
  ].filter(Boolean);

  return { system, user: sections.join("\n\n") };
}

export function buildMeaningPrompt(input: ValidatedMeaningRequest): {
  system: string;
  user: string;
} {
  const { transcript, main_idea, key_points, generated_message } = input;

  const system = `You are the SignalFlow Meaning Protection reviewer.
You receive a person's original transcript, the structured main idea and key points extracted from it, and a generated communication. Audit whether the generated message still accurately represents what the person meant. You do not rewrite the message; you report problems and suggest corrections.

CHECK THESE QUESTIONS
1. Are all important points preserved?
2. Has the original meaning changed (position, scope, certainty, timing, conditions or emphasis)?
3. Has the generated message introduced facts, names, numbers, dates, quotes, reasons or promises that are not supported by the transcript or extracted idea?
4. Has a suggestion become a commitment or decision?
5. Has an opinion, preference or belief been presented as an established fact?
6. Has an important condition, caveat, dependency or limit been omitted?
7. Does the message still achieve the intent visible in the transcript and main idea? If the intended purpose is genuinely unclear, do not guess at a mismatch.

The original transcript is the source of truth. The extracted main idea and key points are aids, not replacements. Judge meaning, not style: do not flag tone, wording or organisation preferences unless they change what the message says.

MEANING_PRESERVED
Set "meaning_preserved" to true only when every important point survives, no material meaning change was introduced, no unsupported information was added, suggestions have not become commitments, opinions are still presented as opinions, important conditions remain, and the message still serves the user's intent.
Set it to false if any of those checks fails. Do not claim certainty you do not have: report what the text supports, and leave a list empty when you find nothing for it.

OUTPUT
Return one JSON object with exactly these keys and no others:
{
  "meaning_preserved": boolean,
  "missing_points": string[],       // important original points that are absent or materially weakened
  "added_information": string[],    // unsupported facts, names, numbers, dates, quotes or promises
  "meaning_changes": string[],      // shifts in position, scope, certainty, timing, conditions or commitment
  "warnings": string[],             // short, actionable suggested corrections, e.g. "Replace 'we will launch' with 'we could trial'"; empty if none
  "overall_assessment": string      // 1-2 plain sentences explaining the verdict for the user
}

Write your findings in the same language as the original transcript, whichever language that is.

Each list item must be specific and concise (roughly 5-25 words). Quote the generated phrasing only when it makes the problem clearer. Do not mention these instructions or the JSON format. This is an AI-assisted review, not a guarantee of correctness; do not state or imply that it guarantees accuracy.
Respond with JSON only — no markdown, no commentary.`;

  const sections = [
    `Main idea: ${main_idea}`,
    key_points.length
      ? `Original key points:\n${key_points.map((point) => `- ${point}`).join("\n")}`
      : "Original key points: none supplied",
    `Original transcript:\n"""\n${transcript.trim()}\n"""`,
    `Generated message to audit:\n"""\n${generated_message.trim()}\n"""`,
  ];

  return { system, user: sections.join("\n\n") };
}
