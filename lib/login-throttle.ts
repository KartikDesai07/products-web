/**
 * Exponential per-account login backoff. Never a permanent lockout — a fixed
 * lock would let an attacker (or a fat-fingered Owner) brick the account, a DoS
 * vector OWASP warns against. Lock starts short and doubles, capped at 15 min.
 */
export const LOCK_THRESHOLD = 5; // failed attempts tolerated before locking
export const BASE_LOCK_MS = 30_000; // first lock: 30s
export const MAX_LOCK_MS = 15 * 60_000; // cap: 15 min

export function lockDurationFor(failedAttempts: number): number {
  if (failedAttempts < LOCK_THRESHOLD) return 0;
  const over = failedAttempts - LOCK_THRESHOLD; // 0,1,2,...
  return Math.min(BASE_LOCK_MS * 2 ** over, MAX_LOCK_MS);
}

export function isLocked(lockedUntil: number | null, now: number): boolean {
  return lockedUntil !== null && lockedUntil > now;
}
