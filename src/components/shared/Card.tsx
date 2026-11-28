import type { ReactNode } from "react";

/** Rounded surface used for every major block of the dashboard. */
export function Card({
  children,
  className = "",
  id,
  as: Tag = "section",
}: {
  children: ReactNode;
  className?: string;
  id?: string;
  as?: "section" | "div" | "article" | "aside";
}) {
  return (
    <Tag
      id={id}
      className={`rounded-2xl border border-slate-200/80 bg-white/95 p-5 shadow-soft sm:p-6 ${className}`}
    >
      {children}
    </Tag>
  );
}
