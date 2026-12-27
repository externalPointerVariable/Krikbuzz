import { randomUUID } from "node:crypto";
import { EventEmitter } from "node:events";
import { getServerEnv } from "@/lib/env";
import { createRedisBridge } from "./redis-bus";

export interface MatchEvent {
  type: "ball" | "commentary" | "chat" | "summary" | "hb";
  matchId: string;
  seq?: number;
  payload: unknown;
}

// Slightly longer than the hub's 25 s heartbeat, which renews it.
const WATCHED_MS = 30_000;

const globalForBus = globalThis as unknown as {
  __busId?: string;
  __watchedAt?: Map<string, number>;
  __matchBus?: EventEmitter;
  __redisBridge?: ReturnType<typeof createRedisBridge>;
};

// server.ts and the bundled routes each load this module, so the id must live with the bridge.
const INSTANCE_ID = (globalForBus.__busId ??= randomUUID());
const watchedAt = (globalForBus.__watchedAt ??= new Map<string, number>());

function markWatched(matchId: string): void {
  // Clients choose the id, so expired entries must not pile up.
  for (const [id, at] of watchedAt) if (Date.now() - at >= WATCHED_MS) watchedAt.delete(id);
  watchedAt.set(matchId, Date.now());
}

export function getMatchBus(): EventEmitter {
  if (!globalForBus.__matchBus) {
    globalForBus.__matchBus = new EventEmitter();
    globalForBus.__matchBus.setMaxListeners(1000);
  }
  const redisUrl = getServerEnv().REDIS_URL;
  if (!globalForBus.__redisBridge && redisUrl) {
    globalForBus.__redisBridge = createRedisBridge(redisUrl, (raw) => {
      try {
        const ev = JSON.parse(raw) as (MatchEvent | { type: "watching"; matchId: string }) & { origin?: string };
        if (ev.origin === INSTANCE_ID) return;
        if (ev.type === "watching") {
          markWatched(ev.matchId);
          return;
        }
        globalForBus.__matchBus?.emit(`match:${ev.matchId}`, ev);
      } catch {
        // ignore malformed frame
      }
    });
  }
  return globalForBus.__matchBus;
}

export function publishMatchEvent(event: MatchEvent): void {
  // Local fans never depend on Redis; the bridge only reaches other instances.
  getMatchBus().emit(`match:${event.matchId}`, event);
  globalForBus.__redisBridge?.publish(event.matchId, JSON.stringify({ ...event, origin: INSTANCE_ID }));
}

const sinceWatched = (matchId: string) => Date.now() - (watchedAt.get(matchId) ?? 0);

/** Tells every instance that a fan has this match on screen: the one running the match may not be the one they are connected to. */
export function announceViewer(matchId: string): void {
  // Announced a moment ago, so everyone already knows.
  if (sinceWatched(matchId) < 1000) return;
  markWatched(matchId);
  getMatchBus();
  globalForBus.__redisBridge?.publish(matchId, JSON.stringify({ type: "watching", matchId, origin: INSTANCE_ID }));
}

/** LLM lines cost quota, so they are only worth asking for while this is true. */
export function isWatched(matchId: string): boolean {
  return sinceWatched(matchId) < WATCHED_MS;
}

export function closeMatchBus(): void {
  globalForBus.__redisBridge?.close();
  globalForBus.__redisBridge = undefined;
}
