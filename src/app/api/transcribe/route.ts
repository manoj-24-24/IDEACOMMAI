import { jsonError, jsonOk } from "@/lib/api/http";
import { checkRateLimit, rateLimitHeaders } from "@/lib/api/rate-limit";
import { AiServiceError } from "@/lib/ai/errors";
import { transcribeAudio } from "@/lib/ai/transcribe";
import { extensionForMimeType } from "@/lib/audio/recorder";
import { isSupportedSpeechLanguage, MIN_AUDIO_BYTES } from "@/lib/constants";
import { getMaxAudioBytes } from "@/lib/env";
import type { ApiErrorCode, Transcript } from "@/types";

export const runtime = "nodejs";
export const maxDuration = 120;

/** MIME types the browser recorders produce, plus common upload formats. */
const ACCEPTED_AUDIO_TYPES = new Set([
  "audio/webm",
  "audio/ogg",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/mpeg",
  "audio/mpga",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/flac",
  "audio/x-flac",
  "video/webm",
  "video/mp4",
]);

const ERROR_STATUS: Record<AiServiceError["code"], ApiErrorCode> = {
  NOT_CONFIGURED: "NOT_CONFIGURED",
  INVALID_AUDIO: "UNPROCESSABLE",
  RATE_LIMITED: "RATE_LIMITED",
  UPSTREAM_ERROR: "UPSTREAM_ERROR",
};

function tooLargeMessage(maxBytes: number): string {
  const megabytes = Math.round(maxBytes / (1024 * 1024));
  return `That recording is too large. Keep recordings under ${megabytes} MB (roughly 10 minutes).`;
}

/**
 * Checks the container signature so a renamed text file cannot reach the
 * transcription provider. Recognises WebM/MKV, Ogg, WAV, FLAC, MP3, MP4/M4A.
 */
async function hasAudioSignature(file: File): Promise<boolean> {
  const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (header.length < 4) return false;

  const ascii = (start: number, length: number) =>
    String.fromCharCode(...header.slice(start, start + length));

  // EBML header (WebM / Matroska)
  if (header[0] === 0x1a && header[1] === 0x45 && header[2] === 0xdf && header[3] === 0xa3) {
    return true;
  }
  if (ascii(0, 4) === "OggS") return true;
  if (ascii(0, 4) === "RIFF") return true; // WAV
  if (ascii(0, 4) === "fLaC") return true;
  if (ascii(0, 3) === "ID3") return true; // MP3 with ID3 tag
  if (header.length >= 8 && ascii(4, 4) === "ftyp") return true; // MP4 / M4A
  // MPEG audio frame sync
  if (header[0] === 0xff && (header[1] & 0xe0) === 0xe0) return true;

  return false;
}

/**
 * POST /api/transcribe
 * multipart/form-data: { audio: File }
 *
 * The audio is read into memory, sent to OpenAI from the server and discarded
 * with the request. Nothing is written to disk and nothing is retained.
 */
export async function POST(request: Request) {
  const maxBytes = getMaxAudioBytes();

  const limit = checkRateLimit(request, "transcribe");
  if (!limit.allowed) {
    return jsonError(
      "RATE_LIMITED",
      limit.message ?? "Too many transcription requests. Wait a moment and try again.",
      rateLimitHeaders(limit),
    );
  }

  // Reject obviously oversized uploads before buffering the multipart body.
  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes + 1024 * 1024) {
    return jsonError("PAYLOAD_TOO_LARGE", tooLargeMessage(maxBytes));
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError(
      "BAD_REQUEST",
      "Could not read the upload. Send multipart/form-data with an 'audio' file.",
    );
  }

  const entry = formData.get("audio");
  if (!entry || typeof entry === "string") {
    return jsonError("BAD_REQUEST", "Attach the recording in the 'audio' field.");
  }

  const audio = entry as File;
  if (!audio.size) {
    return jsonError("BAD_REQUEST", "The recording is empty. Record some audio and try again.");
  }

  if (audio.size > maxBytes) {
    return jsonError("PAYLOAD_TOO_LARGE", tooLargeMessage(maxBytes));
  }

  if (audio.size < MIN_AUDIO_BYTES) {
    return jsonError("BAD_REQUEST", "That recording is too short to transcribe. Try again.");
  }

  const baseType = audio.type.split(";")[0].trim().toLowerCase();
  if (baseType && !ACCEPTED_AUDIO_TYPES.has(baseType)) {
    return jsonError(
      "UNSUPPORTED_MEDIA_TYPE",
      "Unsupported audio type. Record in Chrome, Edge, Safari or Firefox, or upload a WebM, Ogg, MP4, MP3, WAV or FLAC file.",
    );
  }

  let signatureValid = false;
  try {
    signatureValid = await hasAudioSignature(audio);
  } catch {
    signatureValid = false;
  }

  if (!signatureValid) {
    return jsonError(
      "BAD_REQUEST",
      "The uploaded file doesn't look like an audio recording. Record again and retry.",
    );
  }

  // Optional spoken-language hint. "auto" (or no value) lets Whisper detect it.
  const requestedLanguage = formData.get("language");
  let language: string | undefined;
  if (typeof requestedLanguage === "string" && requestedLanguage.trim()) {
    const normalized = requestedLanguage.trim().toLowerCase();
    if (normalized !== "auto") {
      if (!isSupportedSpeechLanguage(normalized)) {
        return jsonError(
          "BAD_REQUEST",
          "Unsupported spoken language. Pick one from the list, or use auto-detect.",
        );
      }
      language = normalized;
    }
  }

  const resolvedType = baseType || "audio/webm";
  const fileName = `recording.${extensionForMimeType(resolvedType)}`;

  try {
    const transcript: Transcript = await transcribeAudio(
      new Blob([await audio.arrayBuffer()], { type: resolvedType }),
      fileName,
      { language },
    );
    return jsonOk(transcript, rateLimitHeaders(limit));
  } catch (error) {
    if (error instanceof AiServiceError) {
      return jsonError(ERROR_STATUS[error.code], error.message);
    }
    return jsonError(
      "INTERNAL_ERROR",
      "Transcription failed unexpectedly. Please try again in a moment.",
    );
  }
}
