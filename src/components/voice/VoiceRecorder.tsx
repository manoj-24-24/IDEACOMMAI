"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { Button } from "@/components/shared/Button";
import { formatBytes, formatDuration } from "@/lib/audio/recorder";
import type { AudioClip } from "@/types";

import { ArrowRightIcon, MicrophoneIcon, PauseIcon, PlayIcon, StopIcon, TrashIcon } from "@/components/shared/icons";

import { useVoiceRecorder } from "./useVoiceRecorder";
import { Waveform } from "./Waveform";

export interface SecondaryAction {
  label: string;
  icon?: ReactNode;
  onClick: () => void;
}

export interface VoiceRecorderProps {
  /** Current recording for this idea, owned by the parent (in-memory only). */
  clip: AudioClip | null;
  /** Called with the finished in-memory clip — never uploads anything. */
  onRecorded: (clip: AudioClip) => void;
  /** Called when the user deletes the recording. Parent revokes the URL. */
  onDelete: () => void;
  /** Called by the Continue button. */
  onContinue?: () => void;
  /** Optional alternative action (e.g. "Type Your Idea"). */
  secondaryAction?: SecondaryAction;
  continueLabel?: string;
}

/**
 * Reusable voice recording panel.
 *
 * Handles permission, live timer, waveform, stop, playback, delete and
 * continue, plus every failure mode (denied, no device, busy, unsupported,
 * interruption, empty recording, browser errors). Audio stays in memory.
 */
export function VoiceRecorder({
  clip,
  onRecorded,
  onDelete,
  onContinue,
  secondaryAction,
  continueLabel = "Continue",
}: VoiceRecorderProps) {
  const recorder = useVoiceRecorder(onRecorded);
  const audioRef = useRef<HTMLAudioElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [positionMs, setPositionMs] = useState(0);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  const recording = recorder.isRecording;
  const hasClip = Boolean(clip);

  // A new (or deleted) recording resets playback.
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
    setPositionMs(0);
    setPlaybackError(null);
  }, [clip?.url]);

  async function togglePlayback() {
    const audio = audioRef.current;
    if (!audio) return;

    try {
      if (audio.paused) {
        await audio.play();
      } else {
        audio.pause();
      }
    } catch {
      setPlaybackError("Playback failed in this browser. You can still continue with the recording.");
    }
  }

  function handleDelete() {
    audioRef.current?.pause();
    onDelete();
    recorder.reset();
  }

  const progress =
    clip && clip.durationMs > 0
      ? Math.min(100, Math.round((positionMs / clip.durationMs) * 100))
      : 0;

  const statusLabel = recording
    ? "Recording — tap stop when you're done"
    : recorder.isRequesting
      ? "Waiting for microphone permission…"
      : clip
        ? "Recording captured"
        : recorder.error
          ? "Recording stopped"
          : "Ready when you are";

  return (
    <div className="flex flex-col">
      <div className="flex flex-col items-center">
        {/* Microphone indicator */}
        <div className="relative flex h-28 w-28 items-center justify-center">
          {recording ? (
            <>
              <span className="absolute inset-0 rounded-full bg-rose-400/25 animate-pulse-ring" />
              <span className="absolute inset-2 rounded-full bg-rose-400/20 animate-pulse-ring [animation-delay:0.5s]" />
            </>
          ) : (
            <span className="absolute inset-2 rounded-full bg-brand-gradient opacity-10 blur-xl" />
          )}

          <div
            aria-hidden="true"
            className={`relative flex h-20 w-20 items-center justify-center rounded-full text-white shadow-[0_18px_40px_-16px_rgba(79,70,229,0.9)] transition-colors duration-300 ${
              recording ? "bg-gradient-to-br from-rose-500 to-red-600" : "bg-brand-gradient"
            }`}
          >
            <MicrophoneIcon className="h-9 w-9" />
            {recording ? (
              <span className="absolute -bottom-0.5 -right-0.5 h-4 w-4 animate-pulse rounded-full bg-rose-500 ring-4 ring-white" />
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex flex-col items-center gap-1.5">
          <p
            className="font-mono text-xl tabular-nums text-slate-800"
            aria-label="Recording duration"
          >
            {formatDuration(recorder.elapsedMs)}
          </p>

          <Waveform levels={recorder.levels} active={recording} />

          <p className="text-xs font-medium text-slate-400" aria-live="polite">
            {statusLabel}
          </p>
          <p className="text-[11px] text-slate-400">Recordings are never uploaded or saved</p>
        </div>
      </div>

      {/* Primary controls */}
      {recording ? (
        <Button
          size="lg"
          onClick={() => void recorder.stop()}
          icon={<StopIcon className="h-4 w-4" />}
          className="mt-4 w-full !bg-gradient-to-r !from-rose-500 !to-red-600"
        >
          Stop Recording
        </Button>
      ) : (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Button
            size="lg"
            onClick={() => void recorder.start()}
            loading={recorder.isRequesting}
            disabled={!recorder.supported || recorder.isRequesting}
            icon={<MicrophoneIcon className="h-4 w-4" />}
            className="flex-1"
          >
            {recorder.isRequesting
              ? "Starting…"
              : hasClip
                ? "Record Again"
                : "Start Recording"}
          </Button>

          {secondaryAction ? (
            <Button
              variant="secondary"
              size="lg"
              onClick={secondaryAction.onClick}
              icon={secondaryAction.icon}
              className="flex-1"
            >
              {secondaryAction.label}
            </Button>
          ) : null}
        </div>
      )}

      {/* Errors */}
      {recorder.error ? (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50/80 px-3.5 py-3"
        >
          <div className="flex items-start gap-2.5">
            <span aria-hidden="true" className="mt-0.5 text-sm leading-none text-red-500">
              ⚠
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-red-800">{recorder.error.message}</p>
              {recorder.error.hint ? (
                <p className="mt-0.5 text-xs leading-relaxed text-red-700/80">
                  {recorder.error.hint}
                </p>
              ) : null}
            </div>
          </div>

          {recorder.error.code !== "unsupported" ? (
            <button
              type="button"
              onClick={() => void recorder.start()}
              className="mt-2 text-xs font-medium text-red-700 underline underline-offset-2 hover:text-red-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
            >
              Try again
            </button>
          ) : null}
        </div>
      ) : null}

      {recorder.notice ? (
        <div className="mt-3 flex items-start justify-between gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
          <span>{recorder.notice}</span>
          <button
            type="button"
            onClick={recorder.clearNotice}
            aria-label="Dismiss notice"
            className="text-amber-700 hover:text-amber-900"
          >
            ×
          </button>
        </div>
      ) : null}

      {/* Playback + actions for the captured clip */}
      {clip && !recording ? (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <audio
            ref={audioRef}
            src={clip.url}
            preload="metadata"
            playsInline
            className="hidden"
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => {
              setIsPlaying(false);
              setPositionMs(0);
            }}
            onTimeUpdate={(event) => {
              setPositionMs(event.currentTarget.currentTime * 1000);
            }}
          />

          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
              Recording
            </span>
            <span className="text-[11px] text-slate-500">
              {formatDuration(clip.durationMs)} · {formatBytes(clip.sizeBytes)} ·{" "}
              <span className="text-slate-400">in-memory</span>
            </span>
          </div>

          <div
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200"
            role="progressbar"
            aria-label="Playback progress"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500 transition-[width] duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void togglePlayback()}
              icon={
                isPlaying ? <PauseIcon className="h-3.5 w-3.5" /> : <PlayIcon className="h-3.5 w-3.5" />
              }
            >
              {isPlaying ? "Pause" : "Play Recording"}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={handleDelete}
              icon={<TrashIcon className="h-3.5 w-3.5" />}
            >
              Delete Recording
            </Button>

            {onContinue ? (
              <Button
                variant="soft"
                size="sm"
                onClick={() => {
                  audioRef.current?.pause();
                  onContinue();
                }}
                icon={<ArrowRightIcon className="h-3.5 w-3.5" />}
              >
                {continueLabel}
              </Button>
            ) : null}
          </div>

          {playbackError ? (
            <p className="mt-2 text-[11px] text-red-600">{playbackError}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
