"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  MAX_RECORDING_MS,
  WAVEFORM_BAR_COUNT,
  describeMicrophoneError,
  extensionForMimeType,
  isRecordingSupported,
  pickSupportedMimeType,
  recorderErrorInfo,
  type RecorderErrorInfo,
} from "@/lib/audio/recorder";
import type { AudioClip, RecorderStatus } from "@/types";

type AudioContextConstructor = typeof AudioContext;

function getAudioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === "undefined") return null;
  const legacy = window as typeof window & { webkitAudioContext?: AudioContextConstructor };
  return window.AudioContext ?? legacy.webkitAudioContext ?? null;
}

/**
 * React binding for MediaRecorder.
 *
 * Responsibilities:
 * - request the microphone on an explicit user gesture;
 * - stream real audio levels into `levels` for the waveform;
 * - emit one in-memory AudioClip on stop;
 * - release tracks, recorder, analyser and animation frames on every exit path.
 *
 * Audio is never uploaded while recording and never persisted.
 */
export function useVoiceRecorder(onRecorded: (clip: AudioClip) => void) {
  const [status, setStatus] = useState<RecorderStatus>("idle");
  const [supported, setSupported] = useState(true);
  const [error, setError] = useState<RecorderErrorInfo | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [levels, setLevels] = useState<number[]>(() => new Array(WAVEFORM_BAR_COUNT).fill(0));

  const onRecordedRef = useRef(onRecorded);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const mimeTypeRef = useRef("audio/webm");
  const finishingRef = useRef(false);
  const statusRef = useRef<RecorderStatus>("idle");

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const levelTimerRef = useRef<number | null>(null);

  useEffect(() => {
    onRecordedRef.current = onRecorded;
  }, [onRecorded]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    setSupported(isRecordingSupported());
  }, []);

  const resetLevels = useCallback(() => {
    setLevels(new Array(WAVEFORM_BAR_COUNT).fill(0));
  }, []);

  const stopStream = useCallback(() => {
    const stream = streamRef.current;
    streamRef.current = null;
    stream?.getTracks().forEach((track) => {
      try {
        track.stop();
      } catch {
        // Track already ended.
      }
    });
  }, []);

  const stopAnalyser = useCallback(() => {
    if (levelTimerRef.current !== null) {
      window.clearInterval(levelTimerRef.current);
      levelTimerRef.current = null;
    }
    try {
      sourceRef.current?.disconnect();
    } catch {
      // Already disconnected.
    }
    sourceRef.current = null;
    analyserRef.current = null;

    const context = audioContextRef.current;
    audioContextRef.current = null;
    if (context && context.state !== "closed") {
      void context.close().catch(() => undefined);
    }

    resetLevels();
  }, [resetLevels]);

  const startAnalyser = useCallback((stream: MediaStream) => {
    const AudioContextCtor = getAudioContextConstructor();
    if (!AudioContextCtor) return;

    try {
      const context = new AudioContextCtor();
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.75;
      // Analyser only — never connect to the destination (that would echo).
      source.connect(analyser);

      audioContextRef.current = context;
      analyserRef.current = analyser;
      sourceRef.current = source;
      void context.resume().catch(() => undefined);

      const samples = new Uint8Array(analyser.frequencyBinCount);

      // Interval rather than requestAnimationFrame: rAF pauses when the tab is
      // not visible, which would freeze the meter during background recording.
      levelTimerRef.current = window.setInterval(() => {
        analyser.getByteFrequencyData(samples);
        const next = Array.from({ length: WAVEFORM_BAR_COUNT }, (_, index) => {
          const start = Math.floor((index * samples.length) / WAVEFORM_BAR_COUNT);
          const end = Math.max(
            start + 1,
            Math.floor(((index + 1) * samples.length) / WAVEFORM_BAR_COUNT),
          );
          let sum = 0;
          for (let i = start; i < end; i += 1) sum += samples[i];
          const average = sum / (end - start);
          return Math.min(1, average / 150);
        });
        setLevels(next);
      }, 70);
    } catch {
      // The waveform is optional; recording continues without it.
    }
  }, []);

  const stop = useCallback(
    async (reason: "manual" | "interrupted" | "max" = "manual") => {
      if (finishingRef.current) return;
      const recorder = recorderRef.current;
      if (!recorder) return;

      finishingRef.current = true;
      const durationMs = Math.max(0, Date.now() - startedAtRef.current);
      const mimeType = recorder.mimeType || mimeTypeRef.current || "audio/webm";

      // Wait for the final dataavailable event before assembling the blob.
      await new Promise<void>((resolve) => {
        if (recorder.state === "inactive") {
          resolve();
          return;
        }

        const done = () => resolve();
        try {
          recorder.addEventListener("stop", done, { once: true });
          recorder.stop();
        } catch {
          resolve();
        }
        // Safety net: never hang the UI on a misbehaving browser.
        window.setTimeout(done, 2000);
      });

      const blob = new Blob(chunksRef.current, { type: mimeType });
      chunksRef.current = [];
      recorderRef.current = null;
      stopAnalyser();
      stopStream();
      setElapsedMs(durationMs);

      if (blob.size === 0) {
        setStatus("error");
        setError(
          reason === "interrupted"
            ? recorderErrorInfo("interrupted")
            : recorderErrorInfo("empty"),
        );
        finishingRef.current = false;
        return;
      }

      const extension = extensionForMimeType(mimeType);
      const clip: AudioClip = {
        blob,
        url: URL.createObjectURL(blob),
        mimeType,
        durationMs,
        sizeBytes: blob.size,
        fileName: `idea-${Date.now()}.${extension}`,
      };

      setStatus("stopped");
      setError(null);
      if (reason === "max") {
        setNotice("Recording stopped automatically at the 10-minute limit.");
      } else if (reason === "interrupted") {
        setNotice("Your microphone disconnected. The audio captured so far was kept.");
      }

      onRecordedRef.current(clip);
      finishingRef.current = false;
    },
    [stopAnalyser, stopStream],
  );

  const handleTrackEnded = useCallback(() => {
    if (statusRef.current !== "recording") return;
    void stop("interrupted");
  }, [stop]);

  const start = useCallback(async () => {
    if (statusRef.current === "recording" || statusRef.current === "requesting") return;

    if (!isRecordingSupported()) {
      setSupported(false);
      setStatus("error");
      setError(recorderErrorInfo("unsupported"));
      return;
    }

    setError(null);
    setNotice(null);
    setElapsedMs(0);
    resetLevels();
    setStatus("requesting");

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (caught) {
      setError(describeMicrophoneError(caught));
      setStatus("error");
      return;
    }

    streamRef.current = stream;
    const track = stream.getAudioTracks()[0];

    if (!track) {
      stopStream();
      setError(recorderErrorInfo("no-microphone"));
      setStatus("error");
      return;
    }

    track.addEventListener("ended", handleTrackEnded);

    const preferred = pickSupportedMimeType();
    mimeTypeRef.current = preferred ?? "audio/webm";

    let recorder: MediaRecorder;
    try {
      recorder = preferred
        ? new MediaRecorder(stream, { mimeType: preferred })
        : new MediaRecorder(stream);
    } catch {
      try {
        recorder = new MediaRecorder(stream);
      } catch {
        stopStream();
        setError(recorderErrorInfo("unsupported"));
        setStatus("error");
        return;
      }
    }

    mimeTypeRef.current = recorder.mimeType || mimeTypeRef.current;
    chunksRef.current = [];

    recorder.ondataavailable = (event: BlobEvent) => {
      if (event.data && event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    recorder.onerror = () => {
      finishingRef.current = true;
      try {
        if (recorder.state !== "inactive") recorder.stop();
      } catch {
        // Recorder already failed.
      }
      chunksRef.current = [];
      recorderRef.current = null;
      stopAnalyser();
      stopStream();
      setElapsedMs(Math.max(0, Date.now() - startedAtRef.current));
      setStatus("error");
      setError(recorderErrorInfo("browser-error"));
      finishingRef.current = false;
    };

    recorderRef.current = recorder;

    try {
      recorder.start(250);
    } catch {
      recorderRef.current = null;
      stopStream();
      setError(recorderErrorInfo("browser-error"));
      setStatus("error");
      return;
    }

    startedAtRef.current = Date.now();
    setStatus("recording");
    startAnalyser(stream);
  }, [handleTrackEnded, resetLevels, startAnalyser, stopAnalyser, stopStream]);

  const reset = useCallback(() => {
    setError(null);
    setNotice(null);
    setElapsedMs(0);
    resetLevels();
    setStatus("idle");
  }, [resetLevels]);

  const clearNotice = useCallback(() => setNotice(null), []);

  // Live timer + automatic stop at the maximum length.
  useEffect(() => {
    if (status !== "recording") return;

    const timer = window.setInterval(() => {
      const elapsed = Date.now() - startedAtRef.current;
      setElapsedMs(elapsed);
      if (elapsed >= MAX_RECORDING_MS) {
        void stop("max");
      }
    }, 200);

    return () => window.clearInterval(timer);
  }, [status, stop]);

  // Release everything if the component unmounts mid-recording.
  useEffect(() => {
    return () => {
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {
          // Ignore teardown races.
        }
      }
      recorderRef.current = null;
      chunksRef.current = [];
      stopAnalyser();
      stopStream();
    };
  }, [stopAnalyser, stopStream]);

  return {
    status,
    supported,
    error,
    notice,
    elapsedMs,
    levels,
    isRecording: status === "recording",
    isRequesting: status === "requesting",
    clearNotice,
    reset,
    start,
    stop,
  };
}
