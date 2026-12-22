const globalForLimit = globalThis as unknown as {
  __rateBuckets?: Map<string, number[]>;
};

function getBuckets() {
  if (!globalForLimit.__rateBuckets) {
    globalForLimit.__rateBuckets = new Map();
  }
  return globalForLimit.__rateBuckets;
}

export function checkRateLimit(
  key: string,
  limit = 5,
  windowMs = 10_000,
  now = Date.now(),
): boolean {
  const buckets = getBuckets();
  const prev = buckets.get(key) ?? [];
  const active = prev.filter((t) => now - t < windowMs);
  if (active.length >= limit) {
    buckets.set(key, active);
    return false;
  }
  active.push(now);
  buckets.set(key, active);
  return true;
}

export function resetRateLimits(): void {
  getBuckets().clear();
}
