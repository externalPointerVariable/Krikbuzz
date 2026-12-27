import { EventEmitter } from "node:events";
import { createRedisBridge } from "./redis-bus";

export interface MatchEvent {
  type: "ball" | "commentary" | "chat" | "summary" | "hb";
  matchId: string;
  seq?: number;
  payload: unknown;
}

const globalForBus = globalThis as unknown as {
  __matchBus?: EventEmitter;
  __redisBridge?: ReturnType<typeof createRedisBridge>;
};

export function getMatchBus(): EventEmitter {
  if (!globalForBus.__matchBus) {
    globalForBus.__matchBus = new EventEmitter();
    globalForBus.__matchBus.setMaxListeners(1000);
  }
  if (!globalForBus.__redisBridge && process.env.REDIS_URL) {
    globalForBus.__redisBridge = createRedisBridge(process.env.REDIS_URL, (raw) => {
      try {
        const ev = JSON.parse(raw) as MatchEvent;
        globalForBus.__matchBus?.emit(`match:${ev.matchId}`, ev);
      } catch {
        // ignore malformed frame
      }
    });
  }
  return globalForBus.__matchBus;
}

export function publishMatchEvent(event: MatchEvent): void {
  const bus = getMatchBus();
  if (globalForBus.__redisBridge) {
    globalForBus.__redisBridge.publish(event.matchId, JSON.stringify(event));
    return;
  }
  bus.emit(`match:${event.matchId}`, event);
}

export function closeMatchBus(): void {
  globalForBus.__redisBridge?.close();
  globalForBus.__redisBridge = undefined;
}
