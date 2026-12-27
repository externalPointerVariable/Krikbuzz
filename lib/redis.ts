import { Redis } from "@upstash/redis";

const globalForRedis = globalThis as unknown as { __upstashRedis?: Redis };

export function hasUpstashEnv(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN,
  );
}

export function getRedis(): Redis | null {
  if (!hasUpstashEnv()) return null;
  if (!globalForRedis.__upstashRedis) {
    globalForRedis.__upstashRedis = Redis.fromEnv();
  }
  return globalForRedis.__upstashRedis;
}
