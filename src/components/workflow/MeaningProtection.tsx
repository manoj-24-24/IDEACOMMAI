"use client";

import { Badge } from "@/components/shared/Badge";
import { Button } from "@/components/shared/Button";
import {
  AlertIcon,
  CheckIcon,
  EditIcon,
  RefreshIcon,
  ShieldIcon,
} from "@/components/shared/icons";
import { hasMeaningConcerns, isMeaningCheckCurrent } from "@/lib/meaning";
import type { GeneratedCommunication, MeaningCheck } from "@/types";

type FindingAccent = "rose" | "amber" | "indigo" | "slate";

const ACCENTS: Record<FindingAccent, { title: string; bullet: string }> = {
  rose: { title: "text-rose-700", bullet: "bg-rose-400" },
  amber: { title: "text-amber-700", bullet: "bg-amber-400" },
  indigo: { title: "text-indigo-700", bullet: "bg-indigo-400" },
  slate: { title: "text-slate-600", bullet: "bg-slate-400" },
};

function FindingList({
  title,
  items,
  accent,
}: {
  title: string;
  items: string[];
  accent: FindingAccent;
}) {
  if (items.length === 0) return null;
  const styles = ACCENTS[accent];

  return (
    <div className="rounded-lg bg-white/70 px-3 py-2.5 ring-1 ring-inset ring-slate-200/70">
      <h5 className={`text-[11px] font-semibold uppercase tracking-wide ${styles.title}`}>
        {title}
      </h5>
      <ul className="mt-1.5 space-y-1.5">
        {items.map((item, index) => (
          <li
            key={`${index}-${item}`}
            className="flex items-start gap-2 text-xs leading-relaxed text-slate-700"
          >
            <span
              aria-hidden="true"
              className={`mt-[6px] h-1 w-1 shrink-0 rounded-full ${styles.bullet}`}
            />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MeaningProtection({
  result,
  transcript,
  keyPoints,
  check,
  loading,
  error,
  editing,
  regenerating,
  onCheck,
  onEdit,
  onRegenerate,
}: {
  result: GeneratedCommunication;
  transcript: string;
  keyPoints: string[];
  check: MeaningCheck | null;
  loading: boolean;
  error: string | null;
  editing: boolean;
  regenerating: boolean;
  onCheck: () => void;
  onEdit: () => void;
  onRegenerate: () => void;
}) {
  const current = isMeaningCheckCurrent(check, result, transcript, keyPoints);
  const activeCheck = current ? check : null;
  const stale = Boolean(check && !current);
  const concerns = activeCheck ? hasMeaningConcerns(activeCheck) : false;
  const hasLists = Boolean(
    activeCheck &&
      (activeCheck.missingPoints.length > 0 ||
        activeCheck.addedInformation.length > 0 ||
        activeCheck.meaningChanges.length > 0 ||
        activeCheck.warnings.length > 0),
  );

  const status = loading ? (
    <Badge tone="neutral">Checking meaning</Badge>
  ) : error ? (
    <Badge tone="warning">Check failed</Badge>
  ) : current ? (
    concerns ? (
      <Badge tone="warning">Review needed</Badge>
    ) : (
      <Badge tone="success">Meaning preserved</Badge>
    )
  ) : stale ? (
    <Badge tone="warning">Check outdated</Badge>
  ) : (
    <Badge tone="neutral">Not checked</Badge>
  );

  return (
    <section
      aria-labelledby="meaning-protection-title"
      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200/70">
            <ShieldIcon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h4
              id="meaning-protection-title"
              className="text-sm font-semibold tracking-tight text-slate-900"
            >
              Meaning Protection
            </h4>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              Compares this message with your transcript and original key points.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {status}
          <Button
            variant="secondary"
            size="sm"
            onClick={onCheck}
            loading={loading}
            disabled={regenerating}
            icon={<ShieldIcon className="h-3.5 w-3.5" />}
          >
            {check ? "Check again" : "Check meaning"}
          </Button>
        </div>
      </div>

      {error ? (
        <div role="alert" className="mt-3 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2.5">
          <p className="flex items-start gap-1.5 text-xs leading-relaxed text-amber-800">
            <AlertIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              <span className="font-medium">The check could not be completed.</span> {error}
            </span>
          </p>
        </div>
      ) : null}

      {loading ? (
        <p
          role="status"
          className="mt-3 flex items-center gap-2 rounded-lg bg-indigo-50/80 px-3 py-2.5 text-xs text-indigo-700"
        >
          <span
            aria-hidden="true"
            className="h-3 w-3 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent"
          />
          Looking for missing points, unsupported additions and meaning changes…
        </p>
      ) : stale ? (
        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2.5">
          <p className="text-xs leading-relaxed text-amber-800">
            You changed the message, transcript or key points after this check. Run it again to
            see whether your meaning is still preserved.
          </p>
        </div>
      ) : activeCheck ? (
        <div className="mt-3 space-y-3">
          {concerns ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-3">
              <p className="flex items-start gap-1.5 text-[13px] font-medium text-rose-800">
                <AlertIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                This message may not fully preserve your meaning.
              </p>
              {activeCheck.overallAssessment ? (
                <p className="mt-1 text-xs leading-relaxed text-rose-900/80">
                  {activeCheck.overallAssessment}
                </p>
              ) : null}
              <p className="mt-1.5 text-xs leading-relaxed text-rose-900/70">
                Before sending, edit the message or regenerate it so it matches what you originally
                said.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {!editing ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={onEdit}
                    icon={<EditIcon className="h-3.5 w-3.5" />}
                  >
                    Edit message
                  </Button>
                ) : null}
                <Button
                  variant="soft"
                  size="sm"
                  onClick={onRegenerate}
                  disabled={editing}
                  loading={regenerating}
                  icon={<RefreshIcon className="h-3.5 w-3.5" />}
                >
                  Regenerate
                </Button>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-3">
              <p className="flex items-center gap-1.5 text-[13px] font-medium text-emerald-800">
                <CheckIcon className="h-3.5 w-3.5" />
                Meaning preserved
              </p>
              <p className="mt-1 text-xs leading-relaxed text-emerald-900/80">
                {activeCheck.overallAssessment ||
                  "The important points and your original position appear to be intact."}
              </p>
            </div>
          )}

          {hasLists ? (
            <div className="grid gap-2.5 sm:grid-cols-2">
              <FindingList
                title="Missing important points"
                items={activeCheck.missingPoints}
                accent="rose"
              />
              <FindingList
                title="Unsupported additions"
                items={activeCheck.addedInformation}
                accent="amber"
              />
              <FindingList
                title="Potential meaning changes"
                items={activeCheck.meaningChanges}
                accent="rose"
              />
              <FindingList
                title="Suggested corrections"
                items={activeCheck.warnings}
                accent="indigo"
              />
            </div>
          ) : (
            <p className="rounded-lg bg-white/70 px-3 py-2 text-xs text-slate-500 ring-1 ring-inset ring-slate-200/70">
              No missing points, unsupported additions or meaning changes found.
            </p>
          )}
        </div>
      ) : (
        <p className="mt-3 rounded-lg bg-white/70 px-3 py-2.5 text-xs leading-relaxed text-slate-500 ring-1 ring-inset ring-slate-200/70">
          No check yet. Run one to see whether anything important was missed, added or changed
          before you send this message.
        </p>
      )}

      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-400">
        <ShieldIcon className="mt-0.5 h-3 w-3 shrink-0" />
        AI-assisted review, not a guarantee of correctness. It can miss things — you are the final
        judge of your meaning.
      </p>
    </section>
  );
}
