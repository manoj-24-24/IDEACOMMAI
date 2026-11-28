import { NextResponse } from "next/server";

import type { ApiErrorBody, ApiErrorCode } from "@/types";

const STATUS_BY_CODE: Record<ApiErrorCode, number> = {
  BAD_REQUEST: 400,
  UNSUPPORTED_MEDIA_TYPE: 415,
  PAYLOAD_TOO_LARGE: 413,
  UNPROCESSABLE: 422,
  RATE_LIMITED: 429,
  NOT_CONFIGURED: 503,
  UPSTREAM_ERROR: 502,
  INTERNAL_ERROR: 500,
};

/** Generous upper bound for a JSON AI request; transcripts are capped at 20k characters. */
export const MAX_JSON_BODY_BYTES = 256 * 1024;

// AI requests contain personal thoughts: never let a browser, proxy or CDN
// cache a response.
const PRIVATE_HEADERS = { "Cache-Control": "no-store" };

export function jsonError(
  code: ApiErrorCode,
  message: string,
  headers: Record<string, string> = {},
): NextResponse<ApiErrorBody> {
  return NextResponse.json(
    { error: { code, message } },
    { status: STATUS_BY_CODE[code], headers: { ...PRIVATE_HEADERS, ...headers } },
  );
}

export function jsonOk<T>(data: T, headers: Record<string, string> = {}): NextResponse<T> {
  return NextResponse.json(data, { headers: { ...PRIVATE_HEADERS, ...headers } });
}

export type JsonBodyResult =
  | { ok: true; value: unknown }
  | { ok: false; reason: "invalid" | "too_large" };

/**
 * Reads a JSON body without throwing, and caps its size so a single request
 * cannot buffer an unbounded payload before validation runs.
 */
export async function readJsonBody(
  request: Request,
  maxBytes = MAX_JSON_BODY_BYTES,
): Promise<JsonBodyResult> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) {
    return { ok: false, reason: "too_large" };
  }

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return { ok: false, reason: "invalid" };
  }

  if (Buffer.byteLength(raw, "utf8") > maxBytes) {
    return { ok: false, reason: "too_large" };
  }

  try {
    return { ok: true, value: JSON.parse(raw) };
  } catch {
    return { ok: false, reason: "invalid" };
  }
}

/** Maps a body-reading failure onto the matching client error. */
export function jsonBodyError(reason: "invalid" | "too_large"): NextResponse<ApiErrorBody> {
  return reason === "too_large"
    ? jsonError("PAYLOAD_TOO_LARGE", "That request is too large. Shorten the text and try again.")
    : jsonError("BAD_REQUEST", "Request body must be valid JSON.");
}
