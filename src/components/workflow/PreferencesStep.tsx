"use client";

import { Badge } from "@/components/shared/Badge";
import { Button } from "@/components/shared/Button";
import { EmptyState } from "@/components/shared/EmptyState";
import { inputClasses } from "@/components/shared/Field";
import { AlertIcon, CheckIcon, SettingsIcon, SparklesIcon } from "@/components/shared/icons";
import {
  AUDIENCE_OPTIONS,
  FORMAT_OPTIONS,
  PURPOSE_OPTIONS,
  TONE_OPTIONS,
  type RequirementOption,
} from "@/lib/constants";
import type { CommunicationRequirements, IdeaSession, StepStatus } from "@/types";

import { StepCard } from "./StepCard";

const MAX_CUSTOM_INSTRUCTIONS = 800;

function OptionGrid<T extends string>({
  name,
  legend,
  hint,
  options,
  value,
  onChange,
  disabled,
}: {
  name: string;
  legend: string;
  hint: string;
  options: ReadonlyArray<RequirementOption<T>>;
  value: T | null;
  onChange: (value: T) => void;
  disabled: boolean;
}) {
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        {legend}
      </legend>
      <p className="mt-0.5 text-[11px] text-slate-400">{hint}</p>

      <div className="mt-2.5 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 xl:grid-cols-4">
        {options.map((option) => {
          const active = value === option.value;

          return (
            <label
              key={option.value}
              className={`group relative flex cursor-pointer items-start justify-between gap-2 rounded-xl border p-3 transition-all focus-within:ring-2 focus-within:ring-indigo-500/50 ${
                active
                  ? "border-indigo-300 bg-indigo-50/70 shadow-sm ring-1 ring-indigo-200/70"
                  : "border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50"
              } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={active}
                onChange={() => onChange(option.value)}
                disabled={disabled}
                className="sr-only"
              />
              <span className="min-w-0">
                <span
                  className={`block text-[13px] font-medium ${active ? "text-indigo-900" : "text-slate-800"}`}
                >
                  {option.label}
                </span>
                <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">
                  {option.hint}
                </span>
              </span>
              <span
                aria-hidden="true"
                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                  active
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : "border-slate-300 bg-white"
                }`}
              >
                {active ? <CheckIcon className="h-2.5 w-2.5" /> : null}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function PreferencesStep({
  session,
  status,
  generating,
  generationError,
  onRequirementsChange,
  onGenerate,
  className = "",
}: {
  session: IdeaSession | null;
  status: StepStatus;
  generating: boolean;
  generationError: string | null;
  onRequirementsChange: (patch: Partial<CommunicationRequirements>) => void;
  onGenerate: () => void;
  className?: string;
}) {
  const requirements = session?.requirements;
  const locked = !session || status === "locked";
  const hasUnderstanding = Boolean(session?.understanding);
  const staleUnderstanding = Boolean(
    session?.understanding &&
      session.understandingSource !== null &&
      session.understandingSource.trim() !== session.transcript.trim(),
  );
  const missing = [
    requirements?.purpose ? null : "purpose",
    requirements?.audience ? null : "audience",
    requirements?.tone ? null : "tone",
    requirements?.format ? null : "format",
  ].filter(Boolean) as string[];
  const complete = missing.length === 0;
  const canGenerate = Boolean(session) && complete && hasUnderstanding && !staleUnderstanding;

  return (
    <StepCard
      id="step-preferences"
      number={4}
      title="Communication requirements"
      description="Tell SignalFlow how to communicate this idea — who it is for and what it should achieve."
      status={status}
      className={className}
    >
      {!session ? (
        <EmptyState
          icon={<SettingsIcon className="h-4 w-4" />}
          title="No idea to shape yet"
          description="Record or type an idea first, then choose how its message should be written."
        />
      ) : (
        <div className="space-y-6">
          {!hasUnderstanding ? (
            <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-500">
              You can choose requirements now. Run understanding above before generating the
              communication.
            </p>
          ) : null}

          {staleUnderstanding ? (
            <p className="flex gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
              <AlertIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Your transcript changed after the idea was understood. Re-run understanding before
              generating so the message matches your latest words.
            </p>
          ) : null}

          <OptionGrid
            name="communication-purpose"
            legend="Communication purpose"
            hint="What should this communication achieve?"
            options={PURPOSE_OPTIONS}
            value={requirements?.purpose ?? null}
            onChange={(purpose) => onRequirementsChange({ purpose })}
            disabled={locked}
          />

          <OptionGrid
            name="target-audience"
            legend="Target audience"
            hint="Who will read or hear it?"
            options={AUDIENCE_OPTIONS}
            value={requirements?.audience ?? null}
            onChange={(audience) => onRequirementsChange({ audience })}
            disabled={locked}
          />

          <OptionGrid
            name="communication-tone"
            legend="Communication tone"
            hint="How should it sound?"
            options={TONE_OPTIONS}
            value={requirements?.tone ?? null}
            onChange={(tone) => onRequirementsChange({ tone })}
            disabled={locked}
          />

          <OptionGrid
            name="output-format"
            legend="Output format"
            hint="What should the final result look like?"
            options={FORMAT_OPTIONS}
            value={requirements?.format ?? null}
            onChange={(format) => onRequirementsChange({ format })}
            disabled={locked}
          />

          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="custom-instructions"
                className="text-[11px] font-semibold uppercase tracking-wide text-slate-500"
              >
                Custom instructions <span className="normal-case text-slate-400">(optional)</span>
              </label>
              <span className="text-[11px] text-slate-400">
                {requirements?.customInstructions.length ?? 0}/{MAX_CUSTOM_INSTRUCTIONS}
              </span>
            </div>
            <textarea
              id="custom-instructions"
              value={requirements?.customInstructions ?? ""}
              onChange={(event) =>
                onRequirementsChange({
                  customInstructions: event.target.value.slice(0, MAX_CUSTOM_INSTRUCTIONS),
                })
              }
              rows={4}
              maxLength={MAX_CUSTOM_INSTRUCTIONS}
              disabled={locked}
              placeholder={`Example: "Explain this idea to my manager in simple professional language and make the important points clear."`}
              className={`${inputClasses} mt-1.5 resize-y leading-relaxed`}
            />
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
              Tell the AI exactly what you need — emphasis, wording, structure, or anything it
              should avoid.
            </p>
          </div>

          {generationError ? (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50/80 px-3.5 py-3">
              <p className="flex items-center gap-1.5 text-[13px] font-medium text-red-800">
                <AlertIcon className="h-3.5 w-3.5" />
                Generation failed
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-red-700/80">{generationError}</p>
            </div>
          ) : null}

          <div className="flex flex-col gap-3 rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50/70 via-white to-violet-50/50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[13px] font-medium text-slate-800">
                <SparklesIcon className="h-3.5 w-3.5 text-indigo-500" />
                Ready to write it
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                {generating
                  ? "Writing your communication from the transcript and these choices…"
                  : !hasUnderstanding
                    ? "Run understanding above to unlock generation."
                    : staleUnderstanding
                      ? "Re-run understanding to unlock generation."
                      : !complete
                        ? `Select ${missing.join(", ")} to continue.`
                        : "Your transcript, understanding and choices go to the generation endpoint."}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {session.result && !generating ? <Badge tone="success">Generated</Badge> : null}
              <Button
                variant="primary"
                size="md"
                onClick={onGenerate}
                disabled={!canGenerate || generating || locked}
                loading={generating}
                icon={<SparklesIcon className="h-4 w-4" />}
                className="w-full sm:w-auto"
              >
                Generate My Communication
              </Button>
            </div>
          </div>

          <p className="text-[11px] leading-relaxed text-slate-400">
            Requirements live in this tab only. Nothing is saved or sent anywhere until you
            generate.
          </p>
        </div>
      )}
    </StepCard>
  );
}
