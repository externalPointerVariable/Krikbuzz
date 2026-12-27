import { Redis } from "@upstash/redis";
import { getServerEnv } from "./env";

const globalForRedis = globalThis as unknown as { __upstashRedis?: Redis };

export function hasUpstashEnv(): boolean {
  const e = getServerEnv();
  return Boolean(e.UPSTASH_REDIS_REST_URL && e.UPSTASH_REDIS_REST_TOKEN);
}

export function getRedis(): Redis | null {
  if (!hasUpstashEnv()) return null;
  if (!globalForRedis.__upstashRedis) {
    globalForRedis.__upstashRedis = Redis.fromEnv();
  }
  return globalForRedis.__upstashRedis;
}
