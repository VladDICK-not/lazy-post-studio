const MAX_FAILED_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const attempts = new Map<string, RateLimitEntry>();

function pruneExpired(now: number): void {
  attempts.forEach((entry, key) => {
    if (entry.resetAt <= now) {
      attempts.delete(key);
    }
  });
}

function getRetryAfterSeconds(resetAt: number, now: number): number {
  return Math.max(1, Math.ceil((resetAt - now) / 1000));
}

export function checkLoginRateLimit(key: string): {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  pruneExpired(now);

  const entry = attempts.get(key);
  if (!entry) {
    return {
      allowed: true,
      remaining: MAX_FAILED_ATTEMPTS,
      retryAfterSeconds: 0,
    };
  }

  if (entry.count >= MAX_FAILED_ATTEMPTS) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: getRetryAfterSeconds(entry.resetAt, now),
    };
  }

  return {
    allowed: true,
    remaining: MAX_FAILED_ATTEMPTS - entry.count,
    retryAfterSeconds: 0,
  };
}

export function recordFailedLogin(key: string): {
  locked: boolean;
  remaining: number;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  pruneExpired(now);

  const existing = attempts.get(key);
  const entry: RateLimitEntry =
    existing && existing.resetAt > now
      ? { count: existing.count + 1, resetAt: existing.resetAt }
      : { count: 1, resetAt: now + WINDOW_MS };

  attempts.set(key, entry);

  const locked = entry.count >= MAX_FAILED_ATTEMPTS;
  return {
    locked,
    remaining: Math.max(0, MAX_FAILED_ATTEMPTS - entry.count),
    retryAfterSeconds: locked ? getRetryAfterSeconds(entry.resetAt, now) : 0,
  };
}

export function resetLoginRateLimit(key: string): void {
  attempts.delete(key);
}
