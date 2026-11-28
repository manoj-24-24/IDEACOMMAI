import type {
  GeneratedCommunication,
  MeaningCheck,
  MeaningValidationResponse,
} from "@/types";

/** The title and message a check reviewed, used to detect later edits. */
export function meaningFingerprint(result: Pick<GeneratedCommunication, "title" | "message">): string {
  return `${result.title.trim()}\n\n${result.message.trim()}`;
}

/** Maps the API response onto the domain check stored with the result. */
export function meaningCheckFromResponse(
  response: MeaningValidationResponse,
  context: {
    result: Pick<GeneratedCommunication, "title" | "message">;
    transcript: string;
    keyPoints: string[];
  },
): MeaningCheck {
  return {
    meaningPreserved: response.meaning_preserved,
    missingPoints: response.missing_points,
    addedInformation: response.added_information,
    meaningChanges: response.meaning_changes,
    warnings: response.warnings,
    overallAssessment: response.overall_assessment,
    checkedText: meaningFingerprint(context.result),
    checkedTranscript: context.transcript.trim(),
    checkedKeyPoints: context.keyPoints.map((point) => point.trim()),
    checkedAt: Date.now(),
  };
}

/** A check only describes the exact message, transcript and points it saw. */
export function isMeaningCheckCurrent(
  check: MeaningCheck | null,
  result: Pick<GeneratedCommunication, "title" | "message">,
  transcript: string,
  keyPoints: string[],
): boolean {
  if (!check) return false;
  if (check.checkedText !== meaningFingerprint(result)) return false;
  if (check.checkedTranscript !== transcript.trim()) return false;

  const points = keyPoints.map((point) => point.trim());
  if (check.checkedKeyPoints.length !== points.length) return false;
  return check.checkedKeyPoints.every((point, index) => point === points[index]);
}

/**
 * Material findings that mean the message may no longer say what the user
 * meant. Advisory warnings alone do not count as serious.
 */
export function hasMeaningConcerns(check: MeaningCheck): boolean {
  return (
    !check.meaningPreserved ||
    check.missingPoints.length > 0 ||
    check.addedInformation.length > 0 ||
    check.meaningChanges.length > 0
  );
}

export function hasMeaningFindings(check: MeaningCheck): boolean {
  return (
    hasMeaningConcerns(check) ||
    check.warnings.length > 0 ||
    check.overallAssessment.length > 0
  );
}
