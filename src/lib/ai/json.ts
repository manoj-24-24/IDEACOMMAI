/**
 * Small helpers for reading model output safely.
 */

/** Extracts a JSON object from a model reply, tolerating code fences. */
export function parseJsonObject(raw: string | null | undefined): Record<string, unknown> {
  if (!raw) throw new Error("Empty model response");

  const trimmed = raw.trim();
  const withoutFence = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  const start = withoutFence.indexOf("{");
  const end = withoutFence.lastIndexOf("}");

  const candidate =
    start !== -1 && end > start ? withoutFence.slice(start, end + 1) : withoutFence;

  const parsed: unknown = JSON.parse(candidate);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("Model response was not a JSON object");
  }

  return parsed as Record<string, unknown>;
}

export function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback;
}

export function asStringArray(value: unknown, max = 12): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, max);
}
