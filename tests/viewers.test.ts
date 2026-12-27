import { EventEmitter } from "node:events";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const bridge = vi.hoisted(() => ({ published: [] as string[], receive: (_raw: string) => {} }));

vi.mock("@/lib/env", () => ({ getServerEnv: () => ({ REDIS_URL: "redis://fake" }) }));
vi.mock("@/server/redis-bus", () => ({
  createRedisBridge: (_url: string, onEvent: (raw: string) => void) => {
    bridge.receive = onEvent;
    return { publish: (_matchId: string, raw: string) => bridge.published.push(raw), close: () => {} };
  },
}));

import { announceViewer, getMatchBus, isWatched } from "@/server/bus";
import { attachWsServer } from "@/server/ws-hub";

function fakeSocket() {
  const ws = new EventEmitter();
  return Object.assign(ws, { readyState: 1, bufferedAmount: 0, send: () => {}, ping: () => ws.emit("pong"), terminate: () => {} });
}

describe("who is watching", () => {
  let wss: ReturnType<typeof attachWsServer>;
  let matchId: string;
  let n = 0;

  const connect = () => {
    const ws = fakeSocket();
    wss.clients.add(ws as never);
    ws.on("close", () => wss.clients.delete(ws as never));
    wss.emit("connection", ws, { url: `/ws?matchId=${matchId}&since=0` });
    return ws;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    matchId = `m${++n}`;
    bridge.published.length = 0;
    wss = attachWsServer();
  });
  afterEach(() => {
    wss.clients.clear();
    wss.close();
    vi.useRealTimers();
  });

  it("does not count a connection that never says its page is visible", () => {
    connect();
    vi.advanceTimersByTime(60_000);
    expect(isWatched(matchId)).toBe(false);
  });

  it("counts a visible page for as long as it stays visible", () => {
    connect().emit("message", Buffer.from("visible"));
    expect(isWatched(matchId)).toBe(true);
    for (let s = 0; s < 180; s++) {
      vi.advanceTimersByTime(1000);
      expect(isWatched(matchId)).toBe(true);
    }
    expect(isWatched("another-match")).toBe(false);
  });

  it("stops counting within 30 s of the page being hidden or closed", () => {
    const hidden = connect();
    hidden.emit("message", Buffer.from("visible"));
    hidden.emit("message", Buffer.from("hidden"));
    vi.advanceTimersByTime(30_000);
    expect(isWatched(matchId)).toBe(false);

    hidden.emit("message", Buffer.from("visible"));
    expect(isWatched(matchId)).toBe(true);
    hidden.emit("close");
    vi.advanceTimersByTime(30_000);
    expect(isWatched(matchId)).toBe(false);
  });

  it("stops counting a page that vanished without closing its connection", () => {
    const ws = connect();
    ws.emit("message", Buffer.from("visible"));
    ws.ping = () => true;
    vi.advanceTimersByTime(30_000);
    expect(isWatched(matchId)).toBe(false);
  });

  it("forgets old matches, since clients choose the id", () => {
    announceViewer(matchId);
    vi.advanceTimersByTime(30_000);
    announceViewer(`${matchId}-next`);
    const { __watchedAt } = globalThis as unknown as { __watchedAt: Map<string, number> };
    expect(__watchedAt.has(matchId)).toBe(false);
  });

  it("shares viewers between instances without sending them to fans", () => {
    announceViewer(matchId);
    expect(bridge.published.map((raw) => JSON.parse(raw))).toEqual([expect.objectContaining({ type: "watching", matchId })]);

    const remote = `${matchId}-remote`;
    const forwarded = vi.fn();
    getMatchBus().on(`match:${remote}`, forwarded);
    bridge.receive(JSON.stringify({ type: "watching", matchId: remote, origin: "other-instance" }));
    expect(isWatched(remote)).toBe(true);
    expect(forwarded).not.toHaveBeenCalled();
  });
});
