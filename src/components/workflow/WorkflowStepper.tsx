"use client";

import { ArrowRightIcon, CheckIcon, LockIcon } from "@/components/shared/icons";
import type { WorkflowStepMeta } from "@/lib/workflow";
import type { WorkflowStep } from "@/types";

export function WorkflowStepper({
  steps,
  onSelect,
}: {
  steps: WorkflowStepMeta[];
  onSelect: (id: WorkflowStep) => void;
}) {
  return (
    <div className="overflow-x-auto pb-1">
      <ol className="flex min-w-max items-center gap-1.5 sm:gap-2">
        {steps.map((step, index) => {
          const locked = step.status === "locked";
          const complete = step.status === "complete";

          return (
            <li key={step.id} className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => onSelect(step.id)}
                disabled={locked}
                aria-label={`Go to step ${index + 1}: ${step.label}${complete ? " (complete)" : locked ? " (locked)" : ""}`}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60 ${
                  complete
                    ? "border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100/70"
                    : locked
                      ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
                      : "border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:text-indigo-700"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-semibold ${
                    complete
                      ? "bg-brand-gradient text-white"
                      : locked
                        ? "bg-slate-200 text-slate-400"
                        : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {complete ? (
                    <CheckIcon className="h-2.5 w-2.5" />
                  ) : locked ? (
                    <LockIcon className="h-2.5 w-2.5" />
                  ) : (
                    index + 1
                  )}
                </span>
                {step.label}
              </button>

              {index < steps.length - 1 ? (
                <ArrowRightIcon
                  aria-hidden="true"
                  className="h-3.5 w-3.5 shrink-0 text-slate-300"
                />
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
