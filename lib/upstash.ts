import { getRedis } from "./redis";

const globalForCache = globalThis as unknown as {
  __memCache?: Map<string, { value: string; exp: number }>;
};

function getMemCache() {
  if (!globalForCache.__memCache) globalForCache.__memCache = new Map();
  return globalForCache.__memCache;
}

export async function cacheGet(key: string): Promise<string | null> {
  const redis = getRedis();
  if (redis) {
    try {
      const res = await redis.get<string>(key);
      if (typeof res === "string") return res;
    } catch {
      // fall back to in-memory
    }
  }
  const hit = getMemCache().get(key);
  if (!hit) return null;
  if (Date.now() > hit.exp) {
    getMemCache().delete(key);
    return null;
  }
  return hit.value;
}

export async function cacheSet(key: string, value: string, ttlSec = 300): Promise<void> {
  const mem = getMemCache();
  if (mem.size > 500) mem.clear();
  mem.set(key, { value, exp: Date.now() + ttlSec * 1000 });
  const redis = getRedis();
  if (redis) {
    await redis.set(key, value, { ex: ttlSec }).catch(() => {});
  }
}
