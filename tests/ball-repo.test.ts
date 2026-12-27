import { describe, expect, it, vi } from "vitest";
import { announceViewer, getMatchBus } from "@/server/bus";

const ops: string[] = [];

const makeChain = (rows: unknown[]) => ({
  from: () => makeChain(rows),
  where: () => makeChain(rows),
  for: async () => rows,
  set: () => makeChain(rows),
  values: () => makeChain(rows),
  returning: async () => rows,
});

const txMock = {
  select: () => {
    ops.push("select");
    return makeChain([{ id: "demo", cycle: 5, innings: 1, scriptId: 1, deliveryIndex: 0 }]);
  },
  update: () => {
    ops.push("update");
    return makeChain([{ lastSeq: 42 }]);
  },
  insert: () => {
    ops.push("insert");
    return makeChain([{ matchId: "demo", seq: 42, cycle: 5, overNo: 1, ballNo: 1, nonStriker: "B", runsBat: 1, extraRuns: 0, extraType: null, wicketType: null }]);
  },
  delete: () => {
    ops.push("delete");
    return makeChain([]);
  },
};

vi.mock("@/lib/db", () => ({
  getDb: () => ({
    transaction: async (fn: (tx: typeof txMock) => Promise<unknown>) => {
      const res = await fn(txMock);
      ops.push("commit");
      return res;
    },
  }),
}));

const enrich = vi.hoisted(() => vi.fn(async () => {}));
vi.mock("@/server/ai-worker", () => ({ enrichBallCommentary: enrich }));

import { stepMatch } from "@/server/ball-repo";

describe("server/ball-repo stepMatch (Drizzle)", () => {
  it("commits transaction, prunes old cycles > 4, and publishes after transaction", async () => {
    ops.length = 0;
    const events: string[] = [];
    const listener = (ev: { type: string; seq?: number }) => {
      events.push(`${ev.type}:${ev.seq}`);
      expect(ops).toContain("commit");
    };
    getMatchBus().on("match:demo", listener);

    const row = await stepMatch("demo");
    getMatchBus().off("match:demo", listener);

    expect(row?.seq).toBe(42);
    expect(events).toEqual(["ball:42"]);
    expect(ops).toContain("delete");
  });

  it("asks the LLM for a line only while someone is watching", async () => {
    enrich.mockClear();
    await stepMatch("demo");
    expect(enrich).not.toHaveBeenCalled();

    announceViewer("demo");
    await stepMatch("demo");
    await stepMatch("demo");
    expect(enrich).toHaveBeenCalledTimes(2);
  });
});
