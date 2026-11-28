"use client";

import type { ApiErrorBody } from "@/types";

/**
 * Typed browser-side API client. Every AI request goes to our own server
 * routes; no secret ever reaches this module.
 */

export class ApiClientError extends Error {
  readonly code: string;

  constructor(message: string, code = "INTERNAL_ERROR") {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.ok) {
    return (await response.json()) as T;
  }

  let message = "Something went wrong. Please try again.";
  let code = "INTERNAL_ERROR";
  try {
    const body = (await response.json()) as ApiErrorBody;
    if (body?.error?.message) message = body.error.message;
    if (body?.error?.code) code = body.error.code;
  } catch {
    // Non-JSON error body: keep the generic message.
  }

  throw new ApiClientError(message, code);
}

export async function postJson<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return parseResponse<T>(response);
}

export async function postAudioFile<T>(
  path: string,
  blob: Blob,
  fileName: string,
  fields: Record<string, string> = {},
): Promise<T> {
  const formData = new FormData();
  formData.append("audio", blob, fileName);
  for (const [key, value] of Object.entries(fields)) {
    if (value) formData.append(key, value);
  }

  const response = await fetch(path, { method: "POST", body: formData });
  return parseResponse<T>(response);
}
