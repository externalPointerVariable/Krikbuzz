import { EventEmitter } from "node:events";
import { describe, expect, it, vi } from "vitest";
import { getMatchBus } from "@/server/bus";

let resolveReplay!: (rows: Array<Record<string, unknown>>) => void;

vi.mock("@/server/ws-replay", () => ({
  fetchReplayBalls: vi.fn(
    () =>
      new Promise<Array<Record<string, unknown>>>((res) => {
        resolveReplay = res;
      }),
  ),
  fetchLatestSeq: vi.fn(async () => 2),
}));

import { handleWsConnection } from "@/server/ws-client";

function makeFakeSocket(bufferedAmount = 0) {
  const emitter = new EventEmitter();
  const sent: Array<{ type: string; seq?: number }> = [];
  const ws = Object.assign(emitter, {
    readyState: 1,
    OPEN: 1,
    bufferedAmount,
    send: vi.fn((raw: string) => {
      sent.push(JSON.parse(raw));
    }),
    terminate: vi.fn(),
  });
  return { ws, sent };
}

describe("server/ws-client buffered replay", () => {
  it("buffers in-flight balls during replay query with zero gaps or duplicates", async () => {
    const { ws, sent } = makeFakeSocket();
    const seenSeqs: number[] = [];
    const done = handleWsConnection(ws as never, "demo", 0, (s) => seenSeqs.push(s));

    getMatchBus().emit("match:demo", { type: "ball", matchId: "demo", seq: 2, payload: { seq: 2 } });
    getMatchBus().emit("match:demo", { type: "ball", matchId: "demo", seq: 3, payload: { seq: 3 } });

    resolveReplay([{ seq: 1 }, { seq: 2 }]);
    await done;

    // 2 was already replayed and must not be sent again.
    for (const seq of [2, 4]) getMatchBus().emit("match:demo", { type: "ball", matchId: "demo", seq, payload: { seq } });
    ws.emit("close");

    const ballSeqs = sent.filter((m) => m.type === "ball").map((m) => m.seq);
    expect(ballSeqs).toEqual([1, 2, 3, 4]);
    expect(Math.max(...seenSeqs)).toBe(4);
  });

  it("drops sockets whose bufferedAmount exceeds 1 MB", async () => {
    const { ws } = makeFakeSocket(1_048_577);
    const done = handleWsConnection(ws as never, "demo", 0, () => {});
    resolveReplay([{ seq: 1 }]);
    await done;
    expect(ws.terminate).toHaveBeenCalled();
  });
});
