/**
 * In-memory per-IP sliding-window rate limiter + daily global call cap.
 *
 * Note: This protects single-instance and demo deployments only.
 * Multi-instance production deployments should replace this with shared
 * storage (e.g., Redis or Supabase) so limits are enforced across instances.
 */

export const IP_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
export const IP_MAX_REQUESTS = 10;
export const DEFAULT_INTAKE_DAILY_CAP = 100;

export interface RateLimitResult {
  allowed: boolean;
  reason?: "ip_limit" | "daily_cap";
  retryAfterSeconds?: number;
  remainingIp: number;
  remainingDaily: number;
}

const ipRequests = new Map<string, number[]>();
let currentUtcDate = "";
let dailyCallCount = 0;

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
  return Math.floor(parsed);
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

export function checkIntakeRateLimit(
  ip: string,
  nowMs: number = Date.now()
): RateLimitResult {
  const dateKey = getUtcDateKey(nowMs);
  if (dateKey !== currentUtcDate) {
    currentUtcDate = dateKey;
    dailyCallCount = 0;
  }

  const dailyCap = getIntakeDailyCap();
  if (dailyCallCount >= dailyCap) {
    return {
      allowed: false,
      reason: "daily_cap",
      remainingIp: 0,
      remainingDaily: 0,
    };
  }

  const windowStart = nowMs - IP_WINDOW_MS;
  const existing = ipRequests.get(ip) ?? [];
  const recent = existing.filter((ts) => ts > windowStart);

  if (recent.length >= IP_MAX_REQUESTS) {
    const oldestInWindow = recent[0] ?? nowMs;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldestInWindow + IP_WINDOW_MS - nowMs) / 1000)
    );
    ipRequests.set(ip, recent);
    return {
      allowed: false,
      reason: "ip_limit",
      retryAfterSeconds,
      remainingIp: 0,
      remainingDaily: Math.max(0, dailyCap - dailyCallCount),
    };
  }

  recent.push(nowMs);
  ipRequests.set(ip, recent);
  dailyCallCount += 1;

  return {
    allowed: true,
    remainingIp: Math.max(0, IP_MAX_REQUESTS - recent.length),
    remainingDaily: Math.max(0, dailyCap - dailyCallCount),
  };
}

export function resetIntakeRateLimiter(): void {
  ipRequests.clear();
  currentUtcDate = "";
  dailyCallCount = 0;
}
