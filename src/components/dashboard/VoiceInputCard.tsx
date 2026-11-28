"use client";

import { Badge } from "@/components/shared/Badge";
import { Card } from "@/components/shared/Card";
import { KeyboardIcon } from "@/components/shared/icons";
import { VoiceRecorder } from "@/components/voice/VoiceRecorder";
import { SPEECH_LANGUAGES } from "@/lib/constants";
import type { AudioClip } from "@/types";

const EXPLANATIONS = [
  {
    number: "1",
    title: "Speak naturally",
    copy: "Record a thought in your own words — no script needed.",
  },
  {
    number: "2",
    title: "Review the transcript",
    copy: "Edit the wording before the idea is structured.",
  },
  {
    number: "3",
    title: "Shape the message",
    copy: "Set purpose, audience, tone and format, then generate.",
  },
];

export function VoiceInputCard({
  clip,
  onRecorded,
  onDiscard,
  onTypeIdea,
  onContinueToTranscript,
  language,
  onLanguageChange,
}: {
  clip: AudioClip | null;
  onRecorded: (clip: AudioClip) => void;
  onDiscard: () => void;
  onTypeIdea: () => void;
  onContinueToTranscript: () => void;
  /** Spoken-language hint sent with the recording ("auto" = detect). */
  language: string;
  onLanguageChange: (language: string) => void;
}) {
  return (
    <Card id="step-record" className="relative flex h-full scroll-mt-24 flex-col overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-brand-gradient opacity-[0.08] blur-2xl"
      />

      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 items-center rounded-full bg-slate-100 px-2.5 text-[11px] font-medium text-slate-500">
            Step 1
          </span>
          <h2 className="text-sm font-semibold text-slate-900">Voice input</h2>
        </div>
        <Badge tone="neutral">Audio stays in memory</Badge>
      </div>
      <p className="relative mt-1 text-sm text-slate-500">
        Start recording and talk through the idea. Stop whenever it feels complete.
      </p>

      <div className="relative mt-4">
        <label
          htmlFor="spoken-language"
          className="text-[11px] font-medium uppercase tracking-wide text-slate-400"
        >
          Spoken language
        </label>
        <select
          id="spoken-language"
          value={language}
          onChange={(event) => onLanguageChange(event.target.value)}
          className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm transition focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
        >
          {SPEECH_LANGUAGES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <p className="mt-1 text-[11px] text-slate-400">
          Auto-detect handles most recordings. Pick a language if a transcript keeps coming
          back wrong or mixed up.
        </p>
      </div>

      <div className="relative mt-4 flex flex-1 flex-col justify-center">
        <VoiceRecorder
          clip={clip}
          onRecorded={onRecorded}
          onDelete={onDiscard}
          onContinue={onContinueToTranscript}
          continueLabel="Continue to transcript"
          secondaryAction={{
            label: "Type Your Idea",
            icon: <KeyboardIcon className="h-4 w-4" />,
            onClick: onTypeIdea,
          }}
        />
      </div>

      <div className="relative mt-6 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3">
        {EXPLANATIONS.map((item) => (
          <div key={item.number} className="flex gap-2.5">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[10px] font-semibold text-indigo-600">
              {item.number}
            </span>
            <div>
              <p className="text-[12px] font-medium text-slate-700">{item.title}</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">{item.copy}</p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
