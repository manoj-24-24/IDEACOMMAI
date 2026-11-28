"use client";

import Image from "next/image";

import { InstallAppButton } from "@/components/pwa/InstallAppButton";
import { Badge } from "@/components/shared/Badge";
import { Button } from "@/components/shared/Button";
import { PlusIcon, SettingsIcon } from "@/components/shared/icons";
import { pluralize } from "@/lib/format";

export function AppHeader({
  ideaCount,
  onNewIdea,
  onOpenSettings,
}: {
  ideaCount: number;
  onNewIdea: () => void;
  onOpenSettings: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-0.5 shadow-[0_10px_24px_-14px_rgba(29,78,216,0.7)] ring-1 ring-slate-200/80">
            <Image
              src="/brand/mark.png"
              alt="IdeaComm AI logo"
              width={40}
              height={40}
              priority
              className="h-full w-full object-contain"
            />
          </span>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <p className="text-[15px] font-semibold tracking-tight text-slate-900">
                IdeaComm AI
              </p>
              <Badge tone="brand" className="hidden sm:inline-flex">
                Beta
              </Badge>
            </div>
            <p className="hidden text-xs text-slate-400 sm:block">
              Speak Your Thoughts. Communicate Your Ideas.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <span className="hidden items-center gap-1.5 rounded-full bg-slate-100/80 px-3 py-1.5 text-xs font-medium text-slate-500 md:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            {ideaCount === 0 ? "No ideas yet" : `${pluralize(ideaCount, "idea")} this session`}
          </span>

          <Button
            size="sm"
            onClick={onNewIdea}
            icon={<PlusIcon className="h-4 w-4" />}
            className="rounded-xl"
          >
            New Idea
          </Button>

          <InstallAppButton />

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-sm transition-all hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60"
          >
            <SettingsIcon className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </header>
  );
}
