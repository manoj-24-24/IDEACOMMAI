import { SparklesIcon } from "@/components/shared/icons";

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200/70 bg-white/60">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <p className="flex items-center gap-1.5">
          <SparklesIcon className="h-3.5 w-3.5 text-indigo-400" />
          IdeaComm AI — Speak Your Thoughts. Communicate Your Ideas.
        </p>
        <p>Real speech-to-text & idea understanding · session-only by design</p>
      </div>
    </footer>
  );
}
