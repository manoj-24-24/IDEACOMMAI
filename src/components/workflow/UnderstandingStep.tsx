"use client";

import { useMemo, useState } from "react";

import { Badge } from "@/components/shared/Badge";
import { Button } from "@/components/shared/Button";
import { EmptyState } from "@/components/shared/EmptyState";
import {
  AlertIcon,
  CheckIcon,
  CloseIcon,
  SparklesIcon,
  SparkBarIcon,
} from "@/components/shared/icons";
import { countWords, pluralize } from "@/lib/format";
import type { IdeaSession, IdeaUnderstanding, StepStatus } from "@/types";

import { StepCard } from "./StepCard";

/* -------------------------------------------------------------------------- */
/* Keyword highlighting                                                       */
/* -------------------------------------------------------------------------- */

const KEYWORD_STYLES = [
  {
    chip: "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
    mark: "bg-indigo-100 text-indigo-900",
  },
  {
    chip: "bg-violet-50 text-violet-700 ring-violet-200/80",
    mark: "bg-violet-100 text-violet-900",
  },
  {
    chip: "bg-sky-50 text-sky-700 ring-sky-200/80",
    mark: "bg-sky-100 text-sky-900",
  },
  {
    chip: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    mark: "bg-emerald-100 text-emerald-900",
  },
  {
    chip: "bg-amber-50 text-amber-800 ring-amber-200/80",
    mark: "bg-amber-100 text-amber-900",
  },
  {
    chip: "bg-rose-50 text-rose-700 ring-rose-200/80",
    mark: "bg-rose-100 text-rose-900",
  },
];

function styleFor(index: number) {
  return KEYWORD_STYLES[index % KEYWORD_STYLES.length];
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Renders text with every extracted keyword tinted in its own colour. */
function HighlightedText({ text, keywords }: { text: string; keywords: string[] }) {
  const rendered = useMemo(() => {
    const usable = keywords.map((keyword) => keyword.trim()).filter((keyword) => keyword.length > 1);
    if (usable.length === 0) return null;

    const styles = new Map<string, string>();
    usable.forEach((keyword, index) => {
      if (!styles.has(keyword.toLowerCase())) {
        styles.set(keyword.toLowerCase(), styleFor(index).mark);
      }
    });

    const pattern = [...usable]
      .sort((a, b) => b.length - a.length)
      .map(escapeRegExp)
      .join("|");
    const parts = text.split(new RegExp(`(${pattern})`, "gi"));

    return { parts, styles };
  }, [text, keywords]);

  if (!rendered) return <>{text}</>;

  return (
    <>
      {rendered.parts.map((part, index) => {
        const mark = rendered.styles.get(part.toLowerCase());
        return mark ? (
          <mark key={index} className={`rounded px-0.5 ${mark}`}>
            {part}
          </mark>
        ) : (
          <span key={index}>{part}</span>
        );
      })}
    </>
  );
}

function KeywordChips({ keywords }: { keywords: string[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {keywords.map((keyword, index) => (
        <li
          key={`${keyword}-${index}`}
          className={`rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset ${styleFor(index).chip}`}
        >
          {keyword}
        </li>
      ))}
    </ul>
  );
}

/* -------------------------------------------------------------------------- */
/* Sections                                                                   */
/* -------------------------------------------------------------------------- */

type MarkerTone = "brand" | "neutral" | "problem" | "solution" | "requirement";

const MARKERS: Record<MarkerTone, string> = {
  brand: "bg-indigo-400",
  neutral: "bg-slate-300",
  problem: "bg-rose-400",
  solution: "bg-emerald-400",
  requirement: "bg-sky-400",
};

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h4 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{title}</h4>
      {hint ? <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">{hint}</p> : null}
      <div className="mt-2">{children}</div>
    </section>
  );
}

function ItemList({
  items,
  tone = "neutral",
  numbered = false,
  empty = "Nothing mentioned.",
}: {
  items: string[];
  tone?: MarkerTone;
  numbered?: boolean;
  empty?: string;
}) {
  if (items.length === 0) {
    return <p className="text-xs text-slate-400">{empty}</p>;
  }

  return (
    <ul className="space-y-2">
      {items.map((item, index) => (
        <li key={`${index}-${item}`} className="flex gap-2.5 text-sm leading-relaxed text-slate-700">
          {numbered ? (
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[10px] font-semibold text-indigo-600">
              {index + 1}
            </span>
          ) : (
            <span
              aria-hidden="true"
              className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${MARKERS[tone]}`}
            />
          )}
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

const fieldClasses =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm transition focus:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-100";
const labelClasses = "text-[11px] font-semibold uppercase tracking-wide text-slate-400";

/** Editable list where each item can be corrected or removed. */
function EditList({
  label,
  items,
  onChange,
}: {
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
}) {
  if (items.length === 0) {
    return <p className="text-xs text-slate-400">Nothing extracted.</p>;
  }

  return (
    <ul className="space-y-2">
      {items.map((item, index) => (
        <li key={index} className="flex items-start gap-2">
          <textarea
            aria-label={`${label} ${index + 1}`}
            value={item}
            rows={2}
            onChange={(event) =>
              onChange(items.map((entry, entryIndex) => (entryIndex === index ? event.target.value : entry)))
            }
            className={`${fieldClasses} min-h-[2.5rem] flex-1 resize-y leading-relaxed`}
          />
          <button
            type="button"
            onClick={() => onChange(items.filter((_, entryIndex) => entryIndex !== index))}
            aria-label={`Remove ${label.toLowerCase()} ${index + 1}`}
            className="mt-1 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60"
          >
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        </li>
      ))}
    </ul>
  );
}

function UnderstandingLoader() {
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
          <p className="text-sm font-medium text-slate-800">Understanding your idea…</p>
          <p className="mt-0.5 text-xs text-slate-500">
            Finding the meaning, the keywords and anything still missing.
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-2" aria-hidden="true">
        {[96, 90, 72, 58].map((width, index) => (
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

function ErrorNotice({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50/80 px-3.5 py-3">
      <p className="flex items-center gap-1.5 text-[13px] font-medium text-red-800">
        <AlertIcon className="h-3.5 w-3.5" />
        Understanding failed
      </p>
      <p className="mt-0.5 text-xs leading-relaxed text-red-700/80">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-2 text-xs font-medium text-red-700 underline underline-offset-2 hover:text-red-900"
      >
        Try again
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Step                                                                       */
/* -------------------------------------------------------------------------- */

export function UnderstandingStep({
  session,
  status,
  loading,
  error,
  onUnderstand,
  onChange,
}: {
  session: IdeaSession | null;
  status: StepStatus;
  loading: boolean;
  error: string | null;
  onUnderstand: () => void;
  onChange: (understanding: IdeaUnderstanding) => void;
}) {
  const [editing, setEditing] = useState(false);
  const understanding = session?.understanding ?? null;
  const words = countWords(session?.transcript ?? "");
  const transcriptReady = (session?.transcript.trim().length ?? 0) >= 3;
  const stale = Boolean(
    understanding &&
      session?.understandingSource !== null &&
      session?.understandingSource !== undefined &&
      session.understandingSource.trim() !== session.transcript.trim(),
  );

  const update = (patch: Partial<IdeaUnderstanding>) => {
    if (!understanding) return;
    onChange({ ...understanding, ...patch });
  };

  return (
    <StepCard
      id="step-understand"
      number={3}
      title="Idea understanding"
      description="The structured meaning behind your words — central idea, keywords, points, gaps and next steps."
      status={status}
    >
      {!session ? (
        <EmptyState
          icon={<SparklesIcon className="h-4 w-4" />}
          title="Nothing to understand yet"
          description="Record a thought or type it in, then run understanding on the transcript."
        />
      ) : loading && !understanding ? (
        <UnderstandingLoader />
      ) : !understanding ? (
        <div className="space-y-4">
          {error ? <ErrorNotice message={error} onRetry={onUnderstand} /> : null}

          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-4">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-sm">
                <SparklesIcon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-slate-800">
                  {transcriptReady ? "Ready to be understood" : "Waiting on a transcript"}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                  {transcriptReady
                    ? `The AI reads the ${pluralize(words, "word")} above and returns a structured understanding you can correct.`
                    : "Add a few words above first. Understanding reads only your transcript — nothing is invented."}
                </p>
              </div>
            </div>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={onUnderstand}
            disabled={!transcriptReady || loading}
            loading={loading}
            icon={<SparklesIcon className="h-3.5 w-3.5" />}
          >
            Understand my idea
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="brand">AI understanding</Badge>
              <Badge tone="neutral">Based on {pluralize(words, "word")}</Badge>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={onUnderstand}
                disabled={loading || !transcriptReady}
                loading={loading}
                icon={<SparklesIcon className="h-3.5 w-3.5" />}
              >
                Re-run
              </Button>
              <button
                type="button"
                onClick={() => setEditing((previous) => !previous)}
                className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60"
              >
                {editing ? "Done editing" : "Edit results"}
              </button>
            </div>
          </div>

          {loading ? (
            <div
              role="status"
              className="flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-700"
            >
              <span
                aria-hidden="true"
                className="h-3 w-3 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent"
              />
              Re-reading your transcript. Results update when it finishes.
            </div>
          ) : null}

          {stale && !loading ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
              Your transcript changed after this understanding was produced. Re-run to refresh it.
            </p>
          ) : null}

          {error ? <ErrorNotice message={error} onRetry={onUnderstand} /> : null}

          {editing ? (
            <div className="space-y-4">
              <p className="rounded-lg bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-500">
                Edits are yours — correct wording, remove what is wrong, or fill a gap. They stay in
                this session and feed the next step.
              </p>

              <label className="block space-y-1.5">
                <span className={labelClasses}>Main idea</span>
                <textarea
                  value={understanding.mainIdea}
                  rows={3}
                  onChange={(event) => update({ mainIdea: event.target.value })}
                  className={`${fieldClasses} resize-y leading-relaxed`}
                />
              </label>

              <label className="block space-y-1.5">
                <span className={labelClasses}>Intent</span>
                <input
                  value={understanding.intent}
                  onChange={(event) => update({ intent: event.target.value })}
                  className={fieldClasses}
                />
              </label>

              <label className="block space-y-1.5">
                <span className={labelClasses}>Desired outcome</span>
                <textarea
                  value={understanding.desiredOutcome}
                  rows={2}
                  onChange={(event) => update({ desiredOutcome: event.target.value })}
                  className={`${fieldClasses} resize-y leading-relaxed`}
                />
              </label>

              <label className="block space-y-1.5">
                <span className={labelClasses}>Keywords (comma separated)</span>
                <input
                  value={understanding.highlightedKeywords.join(", ")}
                  onChange={(event) =>
                    update({
                      highlightedKeywords: event.target.value.split(",").slice(0, 10),
                    })
                  }
                  className={fieldClasses}
                />
              </label>

              <div className="space-y-1.5">
                <span className={labelClasses}>Key points</span>
                <EditList
                  label="Key point"
                  items={understanding.keyPoints}
                  onChange={(keyPoints) => update({ keyPoints })}
                />
              </div>

              <div className="space-y-1.5">
                <span className={labelClasses}>Supporting details</span>
                <EditList
                  label="Supporting detail"
                  items={understanding.supportingDetails}
                  onChange={(supportingDetails) => update({ supportingDetails })}
                />
              </div>

              <div className="space-y-1.5">
                <span className={labelClasses}>Problems</span>
                <EditList
                  label="Problem"
                  items={understanding.problems}
                  onChange={(problems) => update({ problems })}
                />
              </div>

              <div className="space-y-1.5">
                <span className={labelClasses}>Proposed solutions</span>
                <EditList
                  label="Proposed solution"
                  items={understanding.proposedSolutions}
                  onChange={(proposedSolutions) => update({ proposedSolutions })}
                />
              </div>

              <div className="space-y-1.5">
                <span className={labelClasses}>Requirements</span>
                <EditList
                  label="Requirement"
                  items={understanding.requirements}
                  onChange={(requirements) => update({ requirements })}
                />
              </div>

              <div className="space-y-1.5">
                <span className={labelClasses}>Missing information</span>
                <EditList
                  label="Missing information"
                  items={understanding.missingInformation}
                  onChange={(missingInformation) => update({ missingInformation })}
                />
              </div>

              <div className="space-y-1.5">
                <span className={labelClasses}>Clarification questions</span>
                <EditList
                  label="Clarification question"
                  items={understanding.clarificationQuestions}
                  onChange={(clarificationQuestions) => update({ clarificationQuestions })}
                />
              </div>

              <div className="flex justify-end">
                <Button variant="secondary" size="sm" onClick={() => setEditing(false)}>
                  Done editing
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50/70 via-white to-violet-50/50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wide text-indigo-500">
                    Main idea
                  </h4>
                  {understanding.intent ? <Badge tone="brand">{understanding.intent}</Badge> : null}
                </div>
                <p className="mt-1.5 text-[15px] font-medium leading-relaxed text-slate-900">
                  <HighlightedText
                    text={understanding.mainIdea}
                    keywords={understanding.highlightedKeywords}
                  />
                </p>
                {understanding.desiredOutcome ? (
                  <p className="mt-2 flex gap-1.5 text-xs leading-relaxed text-slate-600">
                    <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    <span>
                      <span className="font-medium text-slate-700">Desired outcome: </span>
                      {understanding.desiredOutcome}
                    </span>
                  </p>
                ) : null}
              </div>

              {understanding.highlightedKeywords.length > 0 ? (
                <Section
                  title="Highlighted keywords"
                  hint="Colour marks the important concepts throughout this screen."
                >
                  <KeywordChips keywords={understanding.highlightedKeywords} />
                </Section>
              ) : null}

              <Section title="Key points">
                <ItemList items={understanding.keyPoints} numbered empty="No key points identified." />
              </Section>

              <Section title="Supporting details">
                <ItemList
                  items={understanding.supportingDetails}
                  empty="No supporting details were given."
                />
              </Section>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-rose-100 bg-rose-50/40 p-3.5">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wide text-rose-500">
                    Problems
                  </h4>
                  <div className="mt-2">
                    <ItemList
                      items={understanding.problems}
                      tone="problem"
                      empty="No problems mentioned."
                    />
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-3.5">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wide text-emerald-600">
                    Proposed solutions
                  </h4>
                  <div className="mt-2">
                    <ItemList
                      items={understanding.proposedSolutions}
                      tone="solution"
                      empty="No solutions proposed."
                    />
                  </div>
                </div>
              </div>

              <Section title="Requirements">
                <ItemList
                  items={understanding.requirements}
                  tone="requirement"
                  empty="No requirements mentioned."
                />
              </Section>

              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5">
                <h4 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-amber-700">
                  <AlertIcon className="h-3.5 w-3.5" />
                  Missing or unclear
                </h4>

                {understanding.missingInformation.length === 0 &&
                understanding.clarificationQuestions.length === 0 ? (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-700">
                    <CheckIcon className="h-3.5 w-3.5" />
                    No important gaps detected in what you said.
                  </p>
                ) : (
                  <div className="mt-2 space-y-3">
                    {understanding.missingInformation.length > 0 ? (
                      <ul className="space-y-1.5">
                        {understanding.missingInformation.map((item, index) => (
                          <li key={`${index}-${item}`} className="flex gap-2 text-sm text-amber-900/90">
                            <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                            <span className="leading-relaxed">{item}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    {understanding.clarificationQuestions.length > 0 ? (
                      <div className="border-t border-amber-200/70 pt-2.5">
                        <p className="text-[11px] font-medium text-amber-700">
                          Questions that would fill the gaps
                        </p>
                        <ul className="mt-1 space-y-1">
                          {understanding.clarificationQuestions.map((question, index) => (
                            <li key={`${index}-${question}`} className="text-sm leading-relaxed text-amber-900/90">
                              {question}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </StepCard>
  );
}
