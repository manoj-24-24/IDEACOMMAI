"use client";

import { useEffect, useState } from "react";

import { Badge } from "@/components/shared/Badge";
import { Button } from "@/components/shared/Button";
import { CopyButton } from "@/components/shared/CopyButton";
import { EmptyState } from "@/components/shared/EmptyState";
import {
  AlertIcon,
  ArrowRightIcon,
  CheckIcon,
  CloseIcon,
  EditIcon,
  MessageIcon,
  PlusIcon,
  RefreshIcon,
  SparklesIcon,
} from "@/components/shared/icons";
import {
  AUDIENCE_OPTIONS,
  FORMAT_OPTIONS,
  PURPOSE_OPTIONS,
  TONE_OPTIONS,
} from "@/lib/constants";
import { countWords, pluralize } from "@/lib/format";
import type {
  GeneratedCommunication,
  IdeaSession,
  MeaningCheck,
  StepStatus,
} from "@/types";

import { MeaningProtection } from "./MeaningProtection";
import { StepCard } from "./StepCard";

const fieldClasses =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm transition focus:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-100";
const labelClasses = "text-[11px] font-semibold uppercase tracking-wide text-slate-400";

export function MessageStep({
  session,
  status,
  loading,
  error,
  meaningCheck,
  meaningLoading,
  meaningError,
  onRegenerate,
  onChange,
  onCheckMeaning,
  onStartNewIdea,
  className = "",
}: {
  session: IdeaSession | null;
  status: StepStatus;
  loading: boolean;
  error: string | null;
  meaningCheck: MeaningCheck | null;
  meaningLoading: boolean;
  meaningError: string | null;
  onRegenerate: () => void;
  onChange: (result: GeneratedCommunication) => void;
  onCheckMeaning: () => void;
  onStartNewIdea: () => void;
  className?: string;
}) {
  const result = session?.result ?? null;
  const [editing, setEditing] = useState(false);

  // Switching ideas never leaves another idea's editor open.
  useEffect(() => {
    setEditing(false);
  }, [session?.id]);

  const label = <T extends string>(
    options: ReadonlyArray<{ value: T; label: string }>,
    value: T | null | undefined,
  ): string => options.find((option) => option.value === value)?.label ?? "";

  const toneLabel = label(TONE_OPTIONS, result?.tone);
  const formatLabel = label(FORMAT_OPTIONS, result?.format);
  const purposeLabel = label(PURPOSE_OPTIONS, result?.purpose);
  const audienceLabel = label(AUDIENCE_OPTIONS, result?.audience);
  const words = countWords(result?.message ?? "");
  const takeaways = (result?.keyTakeaways ?? []).filter((item) => item.trim().length > 0);

  const fullText = result
    ? [result.title.trim(), result.message.trim()].filter(Boolean).join("\n\n")
    : "";

  function update(patch: Partial<GeneratedCommunication>) {
    if (!result) return;
    onChange({ ...result, ...patch });
  }

  function updateTakeaway(index: number, value: string) {
    if (!result) return;
    update({
      keyTakeaways: result.keyTakeaways.map((item, itemIndex) =>
        itemIndex === index ? value : item,
      ),
    });
  }

  function removeTakeaway(index: number) {
    if (!result) return;
    update({ keyTakeaways: result.keyTakeaways.filter((_, itemIndex) => itemIndex !== index) });
  }

  return (
    <StepCard
      id="step-message"
      number={5}
      title="Your communication"
      description="The finished communication, key takeaways and a suggested next step."
      status={status}
      className={className}
    >
      {result ? (
        <div className="space-y-4">
          {/* Result header */}
          <div className="overflow-hidden rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/60 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone="brand">{formatLabel}</Badge>
                <Badge tone="neutral">{toneLabel}</Badge>
                {purposeLabel ? <Badge tone="neutral">{purposeLabel}</Badge> : null}
                {audienceLabel ? <Badge tone="neutral">{audienceLabel}</Badge> : null}
                <Badge tone="neutral">{pluralize(words, "word")}</Badge>
              </div>
              {result.clarificationNeeded ? (
                <Badge tone="warning">Review before sending</Badge>
              ) : null}
            </div>

            {editing ? (
              <label className="mt-3 block space-y-1.5">
                <span className={labelClasses}>Generated title</span>
                <input
                  value={result.title}
                  onChange={(event) => update({ title: event.target.value })}
                  className={`${fieldClasses} text-base font-semibold`}
                />
              </label>
            ) : (
              <h4 className="mt-3 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
                {result.title}
              </h4>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <CopyButton value={fullText} label="Copy Message" />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setEditing((previous) => !previous)}
              icon={editing ? <CheckIcon className="h-3.5 w-3.5" /> : <EditIcon className="h-3.5 w-3.5" />}
            >
              {editing ? "Done Editing" : "Edit Message"}
            </Button>
            <Button
              variant="soft"
              size="sm"
              onClick={onRegenerate}
              disabled={editing}
              loading={loading}
              icon={<RefreshIcon className="h-3.5 w-3.5" />}
            >
              Regenerate
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onStartNewIdea}
              icon={<PlusIcon className="h-3.5 w-3.5" />}
            >
              Start New Idea
            </Button>
          </div>

          {editing ? (
            <p className="text-[11px] leading-relaxed text-slate-400">
              Finish editing to regenerate. Your edits stay in this session.
            </p>
          ) : null}

          {loading ? (
            <p
              role="status"
              className="flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-700"
            >
              <span
                aria-hidden="true"
                className="h-3 w-3 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent"
              />
              Regenerating from your original transcript and requirements…
            </p>
          ) : null}

          {error ? (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50/80 px-3.5 py-3">
              <p className="flex items-center gap-1.5 text-[13px] font-medium text-red-800">
                <AlertIcon className="h-3.5 w-3.5" />
                Generation failed
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-red-700/80">{error}</p>
            </div>
          ) : null}

          {result.clarificationNeeded ? (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/60 px-3.5 py-3">
              <AlertIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
              <p className="text-xs leading-relaxed text-amber-800">
                Some context may be missing. Review the message and add any details before sending.
              </p>
            </div>
          ) : null}

          {/* Message body */}
          {editing ? (
            <label className="block space-y-1.5">
              <span className={labelClasses}>Generated message</span>
              <textarea
                value={result.message}
                onChange={(event) => update({ message: event.target.value })}
                rows={14}
                aria-label="Generated message"
                className={`${fieldClasses} resize-y leading-relaxed`}
              />
            </label>
          ) : (
            <div
              aria-label="Generated message"
              className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-4 text-sm leading-relaxed text-slate-800 sm:p-5"
            >
              {result.message}
            </div>
          )}

          <MeaningProtection
            result={result}
            transcript={session?.transcript ?? ""}
            keyPoints={session?.understanding?.keyPoints ?? []}
            check={meaningCheck}
            loading={meaningLoading}
            error={meaningError}
            editing={editing}
            regenerating={loading}
            onCheck={onCheckMeaning}
            onEdit={() => setEditing(true)}
            onRegenerate={onRegenerate}
          />

          {/* Takeaways */}
          {editing ? (
            <div className="space-y-1.5">
              <span className={labelClasses}>Key takeaways</span>
              <ul className="space-y-2">
                {result.keyTakeaways.map((takeaway, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <textarea
                      value={takeaway}
                      rows={2}
                      aria-label={`Key takeaway ${index + 1}`}
                      onChange={(event) => updateTakeaway(index, event.target.value)}
                      className={`${fieldClasses} min-h-[2.5rem] flex-1 resize-y leading-relaxed`}
                    />
                    <button
                      type="button"
                      onClick={() => removeTakeaway(index)}
                      aria-label={`Remove key takeaway ${index + 1}`}
                      className="mt-1 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60"
                    >
                      <CloseIcon className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
              {result.keyTakeaways.length < 6 ? (
                <button
                  type="button"
                  onClick={() => update({ keyTakeaways: [...result.keyTakeaways, ""] })}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-indigo-600 transition-colors hover:bg-indigo-50"
                >
                  <PlusIcon className="h-3 w-3" />
                  Add takeaway
                </button>
              ) : null}
            </div>
          ) : takeaways.length > 0 ? (
            <section>
              <h4 className={labelClasses}>Key takeaways</h4>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {takeaways.map((takeaway, index) => (
                  <li
                    key={`${index}-${takeaway}`}
                    className="flex gap-2.5 rounded-lg bg-slate-50 px-3 py-2.5 text-[13px] leading-relaxed text-slate-700"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-semibold text-indigo-600 ring-1 ring-indigo-100">
                      {index + 1}
                    </span>
                    <span>{takeaway}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {/* Suggested next action */}
          {editing ? (
            <label className="block space-y-1.5">
              <span className={labelClasses}>Suggested next action</span>
              <textarea
                value={result.suggestedNextAction}
                onChange={(event) => update({ suggestedNextAction: event.target.value })}
                rows={2}
                className={`${fieldClasses} resize-y leading-relaxed`}
              />
            </label>
          ) : result.suggestedNextAction ? (
            <div className="flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50/50 px-3.5 py-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-emerald-600 shadow-sm ring-1 ring-emerald-100">
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                  Suggested next action
                </p>
                <p className="mt-0.5 text-sm leading-relaxed text-emerald-900/90">
                  {result.suggestedNextAction}
                </p>
              </div>
            </div>
          ) : null}

          {editing ? (
            <div className="flex justify-end">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setEditing(false)}
                icon={<CheckIcon className="h-3.5 w-3.5" />}
              >
                Done Editing
              </Button>
            </div>
          ) : null}

          <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-400">
            <SparklesIcon className="mt-0.5 h-3 w-3 shrink-0 text-indigo-400" />
            Generated from your own words. Regenerate always uses the original transcript and the
            requirements above, not your edited message.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <EmptyState
            icon={<MessageIcon className="h-4 w-4" />}
            title="Your communication will appear here"
            description={
              !session
                ? "Start with a recording or typed idea to open the workflow."
                : !session.understanding
                  ? "Understand your idea first, then choose how to communicate it."
                  : "Choose a purpose, audience, tone and format above, add any instructions, then press Generate My Communication."
            }
          />
          <p className="text-center text-[11px] leading-relaxed text-slate-400">
            Nothing is generated until you ask. No sample or placeholder messages are shown.
          </p>
        </div>
      )}
    </StepCard>
  );
}
