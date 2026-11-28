"use client";

import { Badge } from "@/components/shared/Badge";
import { Button } from "@/components/shared/Button";
import { Card } from "@/components/shared/Card";
import { EmptyState } from "@/components/shared/EmptyState";
import { SparklesIcon, TrashIcon } from "@/components/shared/icons";
import { countWords, formatRelativeTime, pluralize } from "@/lib/format";
import { sessionTitle } from "@/lib/workflow";
import type { IdeaSession, IdeaSource } from "@/types";

const SOURCE_LABEL: Record<IdeaSource, string> = {
  recording: "Voice",
  typed: "Typed",
};

export function RecentSessions({
  sessions,
  activeId,
  onSelect,
  onDelete,
  onNewIdea,
}: {
  sessions: IdeaSession[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onNewIdea: () => void;
}) {
  return (
    <Card as="aside">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Recent sessions</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Temporary — cleared when you refresh.
          </p>
        </div>
        <Badge tone={sessions.length > 0 ? "brand" : "neutral"}>
          {pluralize(sessions.length, "idea")}
        </Badge>
      </div>

      {sessions.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon={<SparklesIcon className="h-4 w-4" />}
            title="No ideas yet"
            description="Record your first thought or type it in — it will appear here for this session only."
          >
            <Button variant="soft" size="sm" onClick={onNewIdea}>
              Start a new idea
            </Button>
          </EmptyState>
        </div>
      ) : (
        <ul className="mt-3 max-h-[320px] space-y-1.5 overflow-y-auto pr-0.5">
          {sessions.map((session) => {
            const active = session.id === activeId;
            const title = sessionTitle(session);
            const words = countWords(session.transcript);

            return (
              <li
                key={session.id}
                className={`group flex items-start gap-2 rounded-xl border px-2.5 py-2.5 transition-all ${
                  active
                    ? "border-indigo-200 bg-indigo-50/60 shadow-sm"
                    : "border-transparent hover:border-slate-200 hover:bg-slate-50"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelect(session.id)}
                  aria-current={active ? "true" : undefined}
                  className="min-w-0 flex-1 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:ring-offset-2"
                >
                  <span className="flex items-center gap-2">
                    <span className="truncate text-[13px] font-medium text-slate-800">
                      {title}
                    </span>
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-400">
                    <span>{formatRelativeTime(session.createdAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{SOURCE_LABEL[session.source]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{pluralize(words, "word")}</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onDelete(session.id)}
                  aria-label={`Delete ${title}`}
                  className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/60 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                >
                  <TrashIcon className="h-3.5 w-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

    </Card>
  );
}
