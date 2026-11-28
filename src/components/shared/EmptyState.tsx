import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  icon,
  children,
}: {
  title: string;
  description: string;
  icon?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-5 py-8 text-center">
      {icon ? (
        <span className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-indigo-500 shadow-soft ring-1 ring-slate-200/70">
          {icon}
        </span>
      ) : null}
      <p className="text-sm font-medium text-slate-700">{title}</p>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-slate-500">{description}</p>
      {children ? <div className="mt-4">{children}</div> : null}
    </div>
  );
}
