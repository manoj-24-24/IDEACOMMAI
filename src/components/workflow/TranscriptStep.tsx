"use client";

import { useEffect, useRef } from "react";

import { Badge } from "@/components/shared/Badge";
import { Button } from "@/components/shared/Button";
import { EmptyState } from "@/components/shared/EmptyState";
import { inputClasses } from "@/components/shared/Field";
import { ArrowRightIcon, KeyboardIcon, SparkBarIcon } from "@/components/shared/icons";
import { speechLanguageLabel } from "@/lib/constants";
import { countWords, pluralize } from "@/lib/format";
import type { IdeaSession, StepStatus } from "@/types";

import { StepCard } from "./StepCard";

function TranscriptionLoader() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4"
    >
      <div className="flex items-center gap-3">
        <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-indigo-600 shadow-sm">
          <span className="absolute inset-0 animate-ping rounded-full bg-indigo-300/40" />
          <SparkBarIcon className="relative h-4 w-4" />
        </span>
        <div>
          <p className="text-sm font-medium text-slate-800">Transcribing your recording…</p>
          <p className="mt-0.5 text-xs text-slate-500">
            Turning speech into text. Usually a few seconds — nothing is saved.
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-2" aria-hidden="true">
        {[100, 94, 88, 62].map((width, index) => (
          <div
            key={width}
            className="h-2.5 animate-pulse rounded-full bg-indigo-200/70"
            style={{ width: `${width}%`, animationDelay: `${index * 120}ms` }}
          />
        ))}
      </div>
    </div>
  );
}

export function TranscriptStep({
  session,
  status,
  focusSignal,
  onChange,
  hasClip,
  transcribing,
  transcriptionError,
  understandingLoading,
  onTranscribe,
  onContinueToUnderstand,
}: {
  session: IdeaSession | null;
  status: StepStatus;
  focusSignal: number;
  onChange: (value: string) => void;
  hasClip: boolean;
  transcribing: boolean;
  transcriptionError: string | null;
  understandingLoading: boolean;
  onTranscribe: () => void;
  onContinueToUnderstand: () => void;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const words = countWords(session?.transcript ?? "");
  const hasTranscript = (session?.transcript.trim().length ?? 0) >= 3;

  useEffect(() => {
    if (focusSignal === 0 || transcribing) return;
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.scrollIntoView({ behavior: "smooth", block: "center" });
    textarea.focus({ preventScroll: true });
  }, [focusSignal, transcribing]);

  return (
    <StepCard
      id="step-transcript"
      number={2}
      title="Transcript preview"
      description="Your words, ready to review and edit before anything is structured."
      status={status}
    >
      {!session ? (
        <EmptyState
          icon={<KeyboardIcon className="h-4 w-4" />}
          title="No idea in progress"
          description="Record a thought or use “Type Your Idea” to open a transcript."
        />
      ) : (
        <div className="space-y-3">
          {transcribing && !session.transcript ? (
            <TranscriptionLoader />
          ) : (
            <>
              <textarea
                ref={textareaRef}
                id="transcript"
                aria-label="Idea transcript"
                value={session.transcript}
                onChange={(event) => onChange(event.target.value)}
                rows={6}
                disabled={transcribing}
                placeholder="Say or type your idea. It stays in this tab only…"
                className={`${inputClasses} resize-y leading-relaxed`}
              />

              {transcribing ? (
                <p className="flex items-center gap-2 text-xs text-indigo-600">
                  <span
                    aria-hidden="true"
                    className="h-3 w-3 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent"
                  />
                  Transcribing… your current text stays until the new transcript arrives.
                </p>
              ) : null}
            </>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-slate-400">
              {transcribing
                ? "Waiting for the transcript"
                : words === 0
                  ? "Waiting for words"
                  : pluralize(words, "word")}
            </span>
            <div className="flex items-center gap-1.5">
              {speechLanguageLabel(session.transcriptLanguage) ? (
                <Badge tone="neutral">
                  {speechLanguageLabel(session.transcriptLanguage)}
                </Badge>
              ) : null}
              {session.transcriptModel ? (
                <Badge tone="success">{session.transcriptModel}</Badge>
              ) : null}
              <Badge tone="neutral">Editable</Badge>
            </div>
          </div>

          {transcriptionError && !transcribing ? (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50/80 px-3.5 py-3">
              <p className="text-[13px] font-medium text-red-800">Transcription failed</p>
              <p className="mt-0.5 text-xs leading-relaxed text-red-700/80">{transcriptionError}</p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onTranscribe}
                  disabled={!hasClip}
                  className="text-xs font-medium text-red-700 underline underline-offset-2 hover:text-red-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Try again
                </button>
                <span className="text-[11px] text-red-700/70">
                  You can also type or paste the transcript yourself.
                </span>
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={onTranscribe}
              disabled={!hasClip || transcribing}
              loading={transcribing}
              icon={<SparkBarIcon className="h-3.5 w-3.5" />}
            >
              {session.transcript ? "Re-transcribe recording" : "Transcribe recording"}
            </Button>
            <p className="text-[11px] leading-relaxed text-slate-400">
              {hasClip
                ? "Audio is sent to OpenAI only when you choose to transcribe."
                : "Record a thought to enable speech-to-text."}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <p className="max-w-[16rem] text-[11px] leading-relaxed text-slate-400">
              Fix any mistakes first — the transcript is yours to edit.
            </p>
            <Button
              size="sm"
              onClick={onContinueToUnderstand}
              disabled={!hasTranscript || transcribing || understandingLoading}
              loading={understandingLoading}
              icon={<ArrowRightIcon className="h-3.5 w-3.5" />}
            >
              Continue to Understand My Idea
            </Button>
          </div>
        </div>
      )}
    </StepCard>
  );
}
