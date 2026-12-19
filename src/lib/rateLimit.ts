/**
 * In-memory per-IP sliding-window rate limiter + daily global call/spend cap.
 *
 * Hard $5/day Gemini spend protection:
 * - Default INTAKE_DAILY_CAP is 100 calls/day.
 * - Even if INTAKE_DAILY_CAP is raised via env, worst-case spend per call
 *   (<=2,000 input tokens @ $0.30/1M + <=1,024 output tokens @ $2.50/1M = ~$0.00316)
 *   is hard-capped at MAX_INTAKE_DAILY_SPEND_USD ($5/day -> <=1,582 calls/day).
 *
 * Note: This protects single-instance and demo deployments only.
 * Multi-instance production deployments should replace this with shared
 * storage (e.g., Redis or Supabase) so limits are enforced across instances.
 */

export const IP_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
export const IP_MAX_REQUESTS = 10;
export const DEFAULT_INTAKE_DAILY_CAP = 100;
export const INTAKE_MAX_OUTPUT_TOKENS = 1024;
export const MAX_INTAKE_OUTPUT_TOKENS = INTAKE_MAX_OUTPUT_TOKENS;
export const MAX_INTAKE_DAILY_SPEND_USD = 5;
export const WORST_CASE_COST_PER_INTAKE_USD =
  (2_000 * 0.3 + INTAKE_MAX_OUTPUT_TOKENS * 2.5) / 1_000_000;
export const HARD_MAX_DAILY_INTAKE_CALLS = Math.floor(
  MAX_INTAKE_DAILY_SPEND_USD / WORST_CASE_COST_PER_INTAKE_USD
);

export interface RateLimitResult {
  allowed: boolean;
  reason?: "ip_limit" | "daily_cap";
  retryAfterSeconds?: number;
  remainingIp: number;
  remainingDaily: number;
}

interface LimiterBucket {
  ipRequests: Map<string, number[]>;
  currentUtcDate: string;
  dailyCallCount: number;
}

const intakeBucket: LimiterBucket = {
  ipRequests: new Map(),
  currentUtcDate: "",
  dailyCallCount: 0,
};

const reportBucket: LimiterBucket = {
  ipRequests: new Map(),
  currentUtcDate: "",
  dailyCallCount: 0,
};

function getUtcDateKey(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

export function getIntakeDailyCap(): number {
  const raw = process.env.INTAKE_DAILY_CAP;
  if (raw === undefined || raw.trim() === "") {
    return DEFAULT_INTAKE_DAILY_CAP;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return DEFAULT_INTAKE_DAILY_CAP;
  }
  return Math.min(Math.floor(parsed), HARD_MAX_DAILY_INTAKE_CALLS);
}

export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) {
      return firstIp;
    }
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }
  return "unknown";
}

function checkBucketRateLimit(
  bucket: LimiterBucket,
  ip: string,
  dailyCap: number,
  nowMs: number
): RateLimitResult {
  const dateKey = getUtcDateKey(nowMs);
  if (dateKey !== bucket.currentUtcDate) {
    bucket.currentUtcDate = dateKey;
    bucket.dailyCallCount = 0;
  }

  if (bucket.dailyCallCount >= dailyCap) {
    return {
      allowed: false,
      reason: "daily_cap",
      remainingIp: 0,
      remainingDaily: 0,
    };
  }

  const windowStart = nowMs - IP_WINDOW_MS;
  const existing = bucket.ipRequests.get(ip) ?? [];
  const recent = existing.filter((ts) => ts > windowStart);

  if (recent.length >= IP_MAX_REQUESTS) {
    const oldestInWindow = recent[0] ?? nowMs;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldestInWindow + IP_WINDOW_MS - nowMs) / 1000)
    );
    bucket.ipRequests.set(ip, recent);
    return {
      allowed: false,
      reason: "ip_limit",
      retryAfterSeconds,
      remainingIp: 0,
      remainingDaily: Math.max(0, dailyCap - bucket.dailyCallCount),
    };
  }

  recent.push(nowMs);
  bucket.ipRequests.set(ip, recent);
  bucket.dailyCallCount += 1;

  return {
    allowed: true,
    remainingIp: Math.max(0, IP_MAX_REQUESTS - recent.length),
    remainingDaily: Math.max(0, dailyCap - bucket.dailyCallCount),
  };
}

export function checkIntakeRateLimit(
  ip: string,
  nowMs: number = Date.now()
): RateLimitResult {
  return checkBucketRateLimit(intakeBucket, ip, getIntakeDailyCap(), nowMs);
}

export function checkReportRateLimit(
  ip: string,
  nowMs: number = Date.now()
): RateLimitResult {
  return checkBucketRateLimit(reportBucket, ip, 500, nowMs);
}

export function resetIntakeRateLimiter(): void {
  intakeBucket.ipRequests.clear();
  intakeBucket.currentUtcDate = "";
  intakeBucket.dailyCallCount = 0;
  reportBucket.ipRequests.clear();
  reportBucket.currentUtcDate = "";
  reportBucket.dailyCallCount = 0;
}
