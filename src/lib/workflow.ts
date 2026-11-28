import type { IdeaSession, StepStatus, WorkflowStep } from "@/types";

export interface WorkflowStepMeta {
  id: WorkflowStep;
  label: string;
  status: StepStatus;
}

/** Derives progress for the workflow rail from the active session. */
export function getWorkflowSteps(session: IdeaSession | null): WorkflowStepMeta[] {
  const transcript = session?.transcript.trim() ?? "";
  const hasTranscript = transcript.length >= 3;
  const hasRecording = Boolean(session?.hasRecording);
  const hasUnderstanding = Boolean(session?.understanding);
  const hasResult = Boolean(session?.result);

  return [
    {
      id: "record",
      label: "Record",
      status: hasRecording || hasTranscript ? "complete" : "ready",
    },
    {
      id: "transcript",
      label: "Transcript",
      status: hasTranscript ? "complete" : hasRecording ? "ready" : "locked",
    },
    {
      id: "understand",
      label: "Understand",
      status: hasUnderstanding ? "complete" : hasTranscript ? "ready" : "locked",
    },
    {
      id: "preferences",
      label: "Requirements",
      status: hasTranscript ? "ready" : "locked",
    },
    {
      id: "message",
      label: "Message",
      status: hasResult ? "complete" : hasUnderstanding ? "ready" : "locked",
    },
  ];
}

export function sessionTitle(session: IdeaSession | null, fallback = "Untitled idea"): string {
  if (!session) return fallback;
  if (session.title) return session.title;

  const words = session.transcript.trim().split(/\s+/).filter(Boolean).slice(0, 7);
  if (words.length === 0) return fallback;
  const short = words.join(" ").replace(/[.,;:!?]+$/, "");
  return session.transcript.trim().split(/\s+/).length > 7 ? `${short}…` : short;
}
