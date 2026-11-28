"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { DownloadIcon } from "@/components/shared/icons";

/** Chromium-only event; not part of the DOM typings. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** Set by the capture script in the root layout. */
type InstallWindow = Window & { __installPromptEvent?: BeforeInstallPromptEvent };

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

const isIos = () =>
  /iphone|ipad|ipod/i.test(window.navigator.userAgent) ||
  // iPadOS 13+ reports a desktop Mac user agent.
  (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);

/**
 * Install affordance for the PWA.
 *
 * The button is shown to every visitor who isn't already running the installed
 * app, because `beforeinstallprompt` is not reliable: Chrome fires it only when
 * it decides the app qualifies, and several browsers never fire it at all. When
 * the event is available a click opens the real install dialog; otherwise the
 * panel shows the exact menu steps for that platform, which is also the only
 * install route iOS offers.
 */
export function InstallAppButton() {
  const [isInstalled, setIsInstalled] = useState(false);
  const [hasNativePrompt, setHasNativePrompt] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [platform, setPlatform] = useState<"ios" | "other">("other");
  const promptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (isStandalone()) {
      setIsInstalled(true);
      return;
    }

    setPlatform(isIos() ? "ios" : "other");

    const adopt = () => {
      const captured = (window as InstallWindow).__installPromptEvent;
      if (captured) {
        promptRef.current = captured;
        setHasNativePrompt(true);
      }
    };

    const handlePrompt = (event: Event) => {
      event.preventDefault();
      promptRef.current = event as BeforeInstallPromptEvent;
      setHasNativePrompt(true);
    };

    const handleInstalled = () => {
      promptRef.current = null;
      setHasNativePrompt(false);
      setShowHelp(false);
      setIsInstalled(true);
    };

    window.addEventListener("beforeinstallprompt", handlePrompt);
    window.addEventListener("installpromptready", adopt);
    window.addEventListener("appinstalled", handleInstalled);

    // The prompt may already have fired before this component mounted.
    adopt();

    return () => {
      window.removeEventListener("beforeinstallprompt", handlePrompt);
      window.removeEventListener("installpromptready", adopt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  useEffect(() => {
    if (!showHelp) return;

    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowHelp(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [showHelp]);

  const handleClick = useCallback(async () => {
    const deferred = promptRef.current;
    if (!deferred) {
      setShowHelp(true);
      return;
    }

    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    promptRef.current = null;
    setHasNativePrompt(false);
    if (outcome === "dismissed") setShowHelp(true);
    else setIsInstalled(true);
  }, []);

  if (isInstalled) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        aria-label="Install this app"
        title="Install SignalFlow on your device"
        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 text-xs font-semibold text-indigo-700 shadow-sm transition-all hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60"
      >
        <DownloadIcon className="h-4 w-4" />
        <span className="hidden sm:inline">Install</span>
      </button>

      {showHelp ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-4 backdrop-blur-sm sm:items-center"
          onClick={(event) => {
            if (event.target === event.currentTarget) setShowHelp(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-title"
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
          >
            <h2 id="install-title" className="text-base font-semibold text-slate-900">
              {platform === "ios" ? "Install on your iPhone or iPad" : "Install SignalFlow"}
            </h2>

            {platform === "ios" ? (
              <ol className="mt-3 space-y-2 text-sm text-slate-600">
                <li>
                  1. Open this page in{" "}
                  <span className="font-medium text-slate-900">Safari</span>.
                </li>
                <li>
                  2. Tap the <span className="font-medium text-slate-900">Share</span> button.
                </li>
                <li>
                  3. Choose{" "}
                  <span className="font-medium text-slate-900">Add to Home Screen</span>, then
                  tap <span className="font-medium text-slate-900">Add</span>.
                </li>
              </ol>
            ) : (
              <ol className="mt-3 space-y-2 text-sm text-slate-600">
                <li>
                  1. Open the browser menu{" "}
                  <span className="font-medium text-slate-900">(⋮ or the share icon)</span>.
                </li>
                <li>
                  2. Choose{" "}
                  <span className="font-medium text-slate-900">Install app</span> or{" "}
                  <span className="font-medium text-slate-900">Add to Home screen</span>.
                </li>
                <li>
                  3. Confirm. SignalFlow then opens full screen from your home screen.
                </li>
              </ol>
            )}

            <p className="mt-3 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-500">
              {hasNativePrompt
                ? "Your browser supports one-click install — close this and tap Install again."
                : "Install needs the HTTPS address of the deployed app, not a local network IP."}
            </p>

            <button
              type="button"
              ref={closeButtonRef}
              onClick={() => setShowHelp(false)}
              className="mt-4 w-full rounded-xl bg-brand-gradient px-4 py-2.5 text-sm font-medium text-white shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60"
            >
              Got it
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
