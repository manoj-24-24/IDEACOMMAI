/**
 * Browser audio helpers built on MediaRecorder.
 *
 * Recorded audio stays in memory as a Blob for the lifetime of the page. It is
 * never uploaded while recording, written to disk or stored in local storage.
 */

/** Hard safety limit so a forgotten recording cannot grow without bound. */
export const MAX_RECORDING_MS = 10 * 60 * 1000;

/** Number of bars rendered by the live waveform. */
export const WAVEFORM_BAR_COUNT = 28;

export type RecorderErrorCode =
  | "unsupported"
  | "permission-denied"
  | "no-microphone"
  | "device-busy"
  | "interrupted"
  | "empty"
  | "browser-error";

export interface RecorderErrorInfo {
  code: RecorderErrorCode;
  message: string;
  hint?: string;
}

const RECORDER_ERRORS: Record<RecorderErrorCode, { message: string; hint?: string }> = {
  unsupported: {
    message: "Recording isn't available in this browser.",
    hint: "Use a recent version of Chrome, Edge, Safari or Firefox, or type your idea instead.",
  },
  "permission-denied": {
    message: "Microphone access was blocked.",
    hint: "Allow microphone access for this site in your browser settings, then try again.",
  },
  "no-microphone": {
    message: "No microphone was found.",
    hint: "Connect a microphone or headset, then try again.",
  },
  "device-busy": {
    message: "The microphone is already in use.",
    hint: "Close other apps or tabs that are recording, then try again.",
  },
  interrupted: {
    message: "Recording was interrupted.",
    hint: "The microphone disconnected or the browser paused capture. Check the device and try again.",
  },
  empty: {
    message: "That recording was empty.",
    hint: "No audio was captured. Check the input device and record again.",
  },
  "browser-error": {
    message: "The recorder hit an unexpected browser error.",
    hint: "Reload the page and try again — your other ideas stay in this tab.",
  },
};

export function recorderErrorInfo(code: RecorderErrorCode): RecorderErrorInfo {
  const entry = RECORDER_ERRORS[code];
  return { code, message: entry.message, hint: entry.hint };
}

/** Maps a getUserMedia rejection onto a user-facing recording error. */
export function describeMicrophoneError(error: unknown): RecorderErrorInfo {
  const name =
    typeof error === "object" && error !== null && "name" in error
      ? String((error as { name?: unknown }).name)
      : "";

  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
    case "SecurityError":
      return recorderErrorInfo("permission-denied");
    case "NotFoundError":
    case "DevicesNotFoundError":
    case "OverconstrainedError":
    case "ConstraintNotSatisfiedError":
      return recorderErrorInfo("no-microphone");
    case "NotReadableError":
    case "TrackStartError":
      return recorderErrorInfo("device-busy");
    case "AbortError":
      return recorderErrorInfo("interrupted");
    default:
      return recorderErrorInfo("browser-error");
  }
}

/**
 * Preferred container/codec pairs, most widely supported first. Safari picks
 * the audio/mp4 entry, Chrome/Firefox pick an Opus variant.
 */
export const PREFERRED_MIME_TYPES: readonly string[] = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/mp4",
  "audio/mpeg",
];

export function isRecordingSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getUserMedia === "function" &&
    typeof window.MediaRecorder !== "undefined"
  );
}

export function pickSupportedMimeType(): string | undefined {
  if (typeof window === "undefined" || typeof window.MediaRecorder === "undefined") {
    return undefined;
  }
  return PREFERRED_MIME_TYPES.find((type) => window.MediaRecorder.isTypeSupported(type));
}

export function extensionForMimeType(mimeType: string): string {
  if (mimeType.includes("webm")) return "webm";
  if (mimeType.includes("ogg")) return "ogg";
  if (mimeType.includes("mp4") || mimeType.includes("m4a")) return "m4a";
  if (mimeType.includes("wav")) return "wav";
  if (mimeType.includes("mpeg")) return "mp3";
  return "webm";
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
