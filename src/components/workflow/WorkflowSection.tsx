"use client";

import { Badge } from "@/components/shared/Badge";
import type { WorkflowStepMeta } from "@/lib/workflow";
import type {
  CommunicationRequirements,
  GeneratedCommunication,
  IdeaSession,
  IdeaUnderstanding,
  MeaningCheck,
  StepStatus,
  WorkflowStep,
} from "@/types";

import { MessageStep } from "./MessageStep";
import { PreferencesStep } from "./PreferencesStep";
import { TranscriptStep } from "./TranscriptStep";
import { UnderstandingStep } from "./UnderstandingStep";
import { WorkflowStepper } from "./WorkflowStepper";

export function WorkflowSection({
  session,
  steps,
  focusSignal,
  onSelectStep,
  onTranscriptChange,
  onRequirementsChange,
  hasClip,
  transcribing,
  transcriptionError,
  onTranscribe,
  onContinueToUnderstand,
  understandingLoading,
  understandingError,
  onUnderstand,
  onUnderstandingChange,
  generationLoading,
  generationError,
  onGenerate,
  onRegenerate,
  onResultChange,
  meaningCheck,
  meaningLoading,
  meaningError,
  onCheckMeaning,
  onStartNewIdea,
}: {
  session: IdeaSession | null;
  steps: WorkflowStepMeta[];
  focusSignal: number;
  onSelectStep: (id: WorkflowStep) => void;
  onTranscriptChange: (value: string) => void;
  onRequirementsChange: (patch: Partial<CommunicationRequirements>) => void;
  hasClip: boolean;
  transcribing: boolean;
  transcriptionError: string | null;
  onTranscribe: () => void;
  onContinueToUnderstand: () => void;
  understandingLoading: boolean;
  understandingError: string | null;
  onUnderstand: () => void;
  onUnderstandingChange: (understanding: IdeaUnderstanding) => void;
  generationLoading: boolean;
  generationError: string | null;
  onGenerate: () => void;
  onRegenerate: () => void;
  onResultChange: (result: GeneratedCommunication) => void;
  meaningCheck: MeaningCheck | null;
  meaningLoading: boolean;
  meaningError: string | null;
  onCheckMeaning: () => void;
  onStartNewIdea: () => void;
}) {
  const statusOf = (id: WorkflowStep): StepStatus =>
    steps.find((step) => step.id === id)?.status ?? "locked";

  return (
    <section aria-labelledby="workflow-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="workflow-title"
            className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl"
          >
            Main workflow
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            From spoken thought to a sendable message — everything stays in this session.
          </p>
        </div>
        <Badge tone="neutral">Session-only</Badge>
      </div>

      <div className="mt-4 rounded-xl border border-slate-200/80 bg-white/90 px-3 py-2.5 shadow-soft">
        <WorkflowStepper steps={steps} onSelect={onSelectStep} />
      </div>

      <div className="mt-4 grid items-start gap-4 xl:grid-cols-2">
        <TranscriptStep
          session={session}
          status={statusOf("transcript")}
          focusSignal={focusSignal}
          onChange={onTranscriptChange}
          hasClip={hasClip}
          transcribing={transcribing}
          transcriptionError={transcriptionError}
          understandingLoading={understandingLoading}
          onTranscribe={onTranscribe}
          onContinueToUnderstand={onContinueToUnderstand}
        />
        <UnderstandingStep
          session={session}
          status={statusOf("understand")}
          loading={understandingLoading}
          error={understandingError}
          onUnderstand={onUnderstand}
          onChange={onUnderstandingChange}
        />
        <PreferencesStep
          session={session}
          status={statusOf("preferences")}
          generating={generationLoading}
          generationError={generationError}
          onRequirementsChange={onRequirementsChange}
          onGenerate={onGenerate}
          className="xl:col-span-2"
        />
        <MessageStep
          session={session}
          status={statusOf("message")}
          loading={generationLoading}
          error={generationError}
          meaningCheck={meaningCheck}
          meaningLoading={meaningLoading}
          meaningError={meaningError}
          onRegenerate={onRegenerate}
          onChange={onResultChange}
          onCheckMeaning={onCheckMeaning}
          onStartNewIdea={onStartNewIdea}
          className="xl:col-span-2"
        />
      </div>
    </section>
  );
}
