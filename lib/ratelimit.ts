import { Ratelimit } from "@upstash/ratelimit";
import { getServerEnv } from "./env";
import { getRedis } from "./redis";

const globalForLimit = globalThis as unknown as {
  __rateBuckets?: Map<string, number[]>;
  __upstashLimiters?: Map<string, Ratelimit>;
};

function getBuckets() {
  if (!globalForLimit.__rateBuckets) globalForLimit.__rateBuckets = new Map();
  return globalForLimit.__rateBuckets;
}

export function checkRateLimit(key: string, limit = 5, windowMs = 10_000, now = Date.now()): boolean {
  const buckets = getBuckets();
  const active = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (active.length >= limit) {
    buckets.set(key, active);
    return false;
  }
  active.push(now);
  buckets.set(key, active);
  return true;
}

export async function checkAsyncRateLimit(key: string, limit = 5, windowMs = 10_000): Promise<boolean> {
  const redis = getRedis();
  if (!redis || getServerEnv().VITEST) return checkRateLimit(key, limit, windowMs);
  const limiterKey = `${limit}:${windowMs}`;
  if (!globalForLimit.__upstashLimiters) globalForLimit.__upstashLimiters = new Map();
  let rl = globalForLimit.__upstashLimiters.get(limiterKey);
  if (!rl) {
    rl = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(limit, `${Math.ceil(windowMs / 1000)} s`),
      prefix: "krikbuzz:rl",
    });
    globalForLimit.__upstashLimiters.set(limiterKey, rl);
  }
  try {
    const { success } = await rl.limit(key);
    return success;
  } catch {
    return checkRateLimit(key, limit, windowMs);
  }
}

export function resetRateLimits(): void {
  getBuckets().clear();
}
