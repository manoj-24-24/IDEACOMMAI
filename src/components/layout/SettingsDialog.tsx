"use client";

import { useEffect, useRef } from "react";

import { Button } from "@/components/shared/Button";
import { CloseIcon, ShieldIcon, TrashIcon } from "@/components/shared/icons";

export function SettingsDialog({
  open,
  onClose,
  sessionCount,
  onClearSession,
}: {
  open: boolean;
  onClose: () => void;
  sessionCount: number;
  onClearSession: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  // Keep the latest callback in a ref so a re-render of the parent does not
  // tear down and re-run this effect (which would bounce focus back out).
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    // Remember what opened the dialog so focus returns there on close.
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    // Focus synchronously: rAF never runs while the tab is in the background.
    closeButtonRef.current?.focus();

    const FOCUSABLE =
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;

      // Keep keyboard focus inside the modal.
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (!focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKey);
      restoreFocusRef.current?.focus();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/25 backdrop-blur-sm"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        aria-describedby="settings-description"
        className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lift animate-fade-up"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h2 id="settings-title" className="text-base font-semibold text-slate-900">
              Settings
            </h2>
            <p id="settings-description" className="mt-0.5 text-sm text-slate-500">
              Session controls and privacy. Nothing is saved.
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[70vh] space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
          <section className="rounded-xl bg-slate-50 p-4">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200/70">
                <ShieldIcon className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-slate-800">Session &amp; privacy</h3>
                <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-slate-500">
                  <li>Ideas live in this tab only and clear on refresh.</li>
                  <li>Recordings are held in memory, never uploaded or stored.</li>
                  <li>No account, no database, no saved history.</li>
                </ul>
              </div>
            </div>
          </section>

          <section>
            <Button
              variant="danger"
              size="sm"
              onClick={onClearSession}
              disabled={sessionCount === 0}
              icon={<TrashIcon className="h-4 w-4" />}
            >
              Clear session ideas{sessionCount > 0 ? ` (${sessionCount})` : ""}
            </Button>
            <p className="mt-2 text-xs text-slate-400">
              {sessionCount === 0
                ? "There is nothing to clear yet."
                : "This removes every temporary idea and revokes its audio."}
            </p>
          </section>
        </div>

        <div className="flex justify-end border-t border-slate-100 bg-slate-50/60 px-5 py-3 sm:px-6">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
