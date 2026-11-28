import type { ReactNode } from "react";

import { CheckIcon, LockIcon } from "@/components/shared/icons";
import type { StepStatus } from "@/types";

export function StepCard({
  id,
  number,
  title,
  description,
  status,
  children,
  className = "",
}: {
  id: string;
  number: number;
  title: string;
  description: string;
  status: StepStatus;
  children: ReactNode;
  className?: string;
}) {
  const locked = status === "locked";
  const complete = status === "complete";
  const ready = status === "ready";

  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`min-w-0 scroll-mt-24 rounded-2xl border bg-white p-5 shadow-soft transition-shadow sm:p-6 ${
        locked
          ? "border-slate-200/70"
          : ready
            ? "border-indigo-200/90 shadow-lift"
            : "border-slate-200/80"
      } ${className}`}
    >
      <header className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[12px] font-semibold ${
            complete
              ? "bg-brand-gradient text-white"
              : locked
                ? "bg-slate-100 text-slate-400"
                : "bg-indigo-50 text-indigo-600"
          }`}
        >
          {complete ? (
            <CheckIcon className="h-4 w-4" />
          ) : locked ? (
            <LockIcon className="h-3.5 w-3.5" />
          ) : (
            number
          )}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 id={`${id}-title`} className="text-sm font-semibold text-slate-900">
              {title}
            </h3>
            {locked ? (
              <span className="text-[11px] font-medium text-slate-400">Locked</span>
            ) : null}
          </div>
          <p className="mt-0.5 text-sm leading-relaxed text-slate-500">{description}</p>
        </div>
      </header>

      <div className={`mt-4 ${locked ? "opacity-60" : ""}`}>{children}</div>
    </section>
  );
}
