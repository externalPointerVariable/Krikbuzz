import { EventEmitter } from "node:events";

export interface MatchEvent {
  type: "ball" | "commentary" | "chat" | "summary" | "hb";
  matchId: string;
  seq?: number;
  payload: unknown;
}

const globalForBus = globalThis as unknown as { __matchBus?: EventEmitter };

export function getMatchBus(): EventEmitter {
  if (!globalForBus.__matchBus) {
    globalForBus.__matchBus = new EventEmitter();
    globalForBus.__matchBus.setMaxListeners(1000);
  }
  return globalForBus.__matchBus;
}

export function publishMatchEvent(event: MatchEvent): void {
  getMatchBus().emit(`match:${event.matchId}`, event);
}

