import "server-only";

import { createHash, randomUUID } from "node:crypto";

/**
 * In-memory limits for the AI routes, in two layers:
 *
 * 1. A per-minute sliding window per client address, to stop bursts.
 * 2. A daily budget per visitor and a daily budget for the whole app, so a
 *    public launch cannot quietly spend the owner's provider credits.
 *
 * This is deliberately dependency-free: the app has no database and no shared
 * cache. Counters live in the process, so a restart or a second instance starts
 * from zero — treat the daily budget as a strong speed bump, not a billing
 * control. Put a provider-side spend limit behind it too.
 *
 * Nothing personal is stored here: visitor ids are hashed, transcripts and
 * audio never reach this module, and every counter disappears with the process.
 */

export interface RateLimitRule {
  limit: number;
  windowMs: number;
}

export const RATE_LIMITS = {
  transcribe: { limit: 6, windowMs: 60_000 },
  understand: { limit: 20, windowMs: 60_000 },
  generate: { limit: 15, windowMs: 60_000 },
  validate: { limit: 20, windowMs: 60_000 },
} satisfies Record<string, RateLimitRule>;

/** Daily ceilings are read from the environment so a launch can be tuned. */
type BudgetKind = "text" | "audio";

function envLimit(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value >= 0 ? Math.floor(value) : fallback;
}

export interface DailyBudget {
  visitor: number;
  global: number;
}

export const DAILY_BUDGETS: Record<BudgetKind, DailyBudget> = {
  text: {
    visitor: envLimit("AI_VISITOR_DAILY_LIMIT", 8),
    global: envLimit("AI_GLOBAL_DAILY_LIMIT", 150),
  },
  audio: {
    visitor: envLimit("AI_TRANSCRIBE_VISITOR_DAILY_LIMIT", 3),
    global: envLimit("AI_TRANSCRIBE_GLOBAL_DAILY_LIMIT", 100),
  },
};

/**
 * The chat routes share one provider token budget, so they share one daily
 * counter. Transcription bills by audio seconds and is counted separately.
 */
const BUCKET_BUDGET: Record<keyof typeof RATE_LIMITS, BudgetKind> = {
  transcribe: "audio",
  understand: "text",
  generate: "text",
  validate: "text",
};

export type RateLimitScope = "minute" | "visitor-daily" | "global-daily";

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
  scope: RateLimitScope;
  /** Set when the limit hit a daily budget, so routes can explain it. */
  message?: string;
  /** Present when a visitor id was minted for this response. */
  setCookie?: string;
}

const VISITOR_COOKIE = "icai_vid";
const VISITOR_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;
const VISITOR_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const buckets = new Map<string, number[]>();
const dailyCounts = new Map<string, number>();

/** Keeps a runaway set of spoofed headers from growing memory without bound. */
const MAX_BUCKETS = 5_000;

/**
 * Uses the proxy-provided client address when present. The value is only held
 * transiently inside the Map key; it is never logged or returned.
 */
function clientAddress(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "local";
}

function readVisitorCookie(request: Request): string | null {
  const raw = request.headers.get("cookie");
  if (!raw) return null;

  for (const part of raw.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    if (part.slice(0, separator).trim() !== VISITOR_COOKIE) continue;

    const value = part.slice(separator + 1).trim();
    return VISITOR_ID_PATTERN.test(value) ? value : null;
  }

  return null;
}

/** UTC days keep the reset moment predictable for everyone. */
function dayKey(now: number): string {
  return new Date(now).toISOString().slice(0, 10);
}

function secondsUntilTomorrow(now: number): number {
  const midnight = Date.UTC(
    new Date(now).getUTCFullYear(),
    new Date(now).getUTCMonth(),
    new Date(now).getUTCDate() + 1,
  );
  return Math.max(1, Math.ceil((midnight - now) / 1000));
}

function pruneDaily(today: string): void {
  if (dailyCounts.size < MAX_BUCKETS) return;
  for (const key of dailyCounts.keys()) {
    if (!key.startsWith(`${today}:`)) dailyCounts.delete(key);
  }
}

export function checkRateLimit(
  request: Request,
  bucket: keyof typeof RATE_LIMITS,
): RateLimitResult {
  const rule = RATE_LIMITS[bucket];
  const budget = DAILY_BUDGETS[BUCKET_BUDGET[bucket]];
  const now = Date.now();
  const today = dayKey(now);
  const minuteKey = `${bucket}:${clientAddress(request)}`;

  // A visitor id lets one person be metered across a changing IP, and keeps a
  // shared office IP from being punished. Clearing cookies resets it, which the
  // global budget still bounds.
  const existingVisitor = readVisitorCookie(request);
  const visitorToken = existingVisitor ?? randomUUID();
  const visitorKey = createHash("sha256").update(visitorToken).digest("hex").slice(0, 16);
  const visitorDailyKey = `${today}:visitor:${BUCKET_BUDGET[bucket]}:${visitorKey}`;
  const globalDailyKey = `${today}:global:${BUCKET_BUDGET[bucket]}`;

  const setCookie =
    existingVisitor === null ? buildVisitorCookie(request, visitorToken) : undefined;

  const base = {
    limit: rule.limit,
    remaining: 0,
    retryAfterSeconds: 0,
    setCookie,
  } satisfies Omit<RateLimitResult, "allowed" | "scope">;

  // 1. Per-minute burst window.
  const recent = (buckets.get(minuteKey) ?? []).filter((stamp) => now - stamp < rule.windowMs);
  if (recent.length >= rule.limit) {
    const oldest = recent[0] ?? now;
    buckets.set(minuteKey, recent);
    return {
      ...base,
      allowed: false,
      scope: "minute",
      retryAfterSeconds: Math.max(1, Math.ceil((rule.windowMs - (now - oldest)) / 1000)),
    };
  }

  // 2. Whole-app daily budget: the hard ceiling on the owner's provider spend.
  const globalUsed = dailyCounts.get(globalDailyKey) ?? 0;
  if (globalUsed >= budget.global) {
    return {
      ...base,
      allowed: false,
      scope: "global-daily",
      limit: budget.global,
      retryAfterSeconds: secondsUntilTomorrow(now),
      message:
        "The app has reached its shared AI quota for today. Please try again tomorrow — the limit resets at midnight UTC.",
    };
  }

  // 3. This visitor's daily budget: fair turns for everyone who shows up.
  const visitorUsed = dailyCounts.get(visitorDailyKey) ?? 0;
  if (visitorUsed >= budget.visitor) {
    return {
      ...base,
      allowed: false,
      scope: "visitor-daily",
      limit: budget.visitor,
      retryAfterSeconds: secondsUntilTomorrow(now),
      message: `You've used your ${budget.visitor} free AI requests for today. The allowance resets at midnight UTC.`,
    };
  }

  // Allowed: consume one unit from every window at once.
  recent.push(now);
  buckets.set(minuteKey, recent);
  dailyCounts.set(globalDailyKey, globalUsed + 1);
  dailyCounts.set(visitorDailyKey, visitorUsed + 1);
  pruneDaily(today);

  if (buckets.size > MAX_BUCKETS) {
    for (const [entryKey, stamps] of buckets) {
      if (stamps.length === 0 || now - stamps[stamps.length - 1] > rule.windowMs * 5) {
        buckets.delete(entryKey);
      }
      if (buckets.size <= MAX_BUCKETS) break;
    }
  }

  return {
    ...base,
    allowed: true,
    scope: "minute",
    remaining: Math.max(
      0,
      Math.min(rule.limit - recent.length, budget.visitor - visitorUsed - 1),
    ),
  };
}

function buildVisitorCookie(request: Request, token: string): string {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const isHttps =
    forwardedProto === "https" || new URL(request.url).protocol === "https:";

  return [
    `${VISITOR_COOKIE}=${token}`,
    "Path=/",
    `Max-Age=${VISITOR_COOKIE_MAX_AGE_SECONDS}`,
    "HttpOnly",
    "SameSite=Lax",
    isHttps ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");
}

/** Headers that let a well-behaved client back off before it is blocked. */
export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Scope": result.scope,
  };
  if (!result.allowed) headers["Retry-After"] = String(result.retryAfterSeconds);
  if (result.setCookie) headers["Set-Cookie"] = result.setCookie;
  return headers;
}
