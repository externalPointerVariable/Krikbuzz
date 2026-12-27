import { DrizzleQueryError } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { keywordRoute } from "@/lib/ask-intents";
import { signToken } from "@/lib/auth/jwt";
import { resolveNextDelivery } from "@/lib/cricket/cursor";
import { generateInningsScript } from "@/lib/cricket/scripts";
import { handleMatchWsMessage } from "@/lib/hooks/match-ws-helpers";
import { pgErrorCode } from "@/lib/pg-error";
import { resetRateLimits } from "@/lib/ratelimit";
import { useMatchStore } from "@/lib/stores/match-store";

const db = vi.hoisted(() => ({
  match: {} as Record<string, unknown>,
  inserted: [] as Array<Record<string, unknown>>,
  rows: [] as unknown[],
  insertError: null as unknown,
}));
const scoreOver = vi.hoisted(() => vi.fn());

vi.mock("@/lib/db", () => {
  const chain = (rows: () => unknown[]): Record<string, unknown> => {
    const c: Record<string, unknown> = {};
    for (const k of ["from", "where", "set", "groupBy", "orderBy", "limit"]) c[k] = () => c;
    c.for = async () => rows();
    c.returning = async () => rows();
    c.then = (ok: (v: unknown) => unknown, no: (e: unknown) => unknown) => Promise.resolve(rows()).then(ok, no);
    return c;
  };
  const tx = {
    select: () => chain(() => [db.match]),
    update: () => chain(() => [{ lastSeq: 7 }]),
    delete: () => chain(() => []),
    insert: () => ({
      values: (v: Record<string, unknown>) => ({
        returning: async () => {
          if (db.insertError) throw db.insertError;
          db.inserted.push(v);
          return [v];
        },
      }),
    }),
  };
  return {
    getDb: () => ({ ...tx, select: () => chain(() => db.rows), transaction: (fn: (t: typeof tx) => unknown) => fn(tx) }),
  };
});
vi.mock("@/server/prediction-repo", () => ({ scoreOverPredictions: scoreOver }));
vi.mock("@/server/summary-repo", () => ({ generateInningsSummary: vi.fn(async () => {}) }));
vi.mock("@/server/ai-worker", () => ({ enrichBallCommentary: vi.fn(async () => {}) }));

import { POST as postChat } from "@/app/api/matches/[id]/chat/route";
import { ASK_REFUSAL } from "@/lib/ask-intents";
import { queryBowlerFigures } from "@/server/ask-sql";
import { stepMatch } from "@/server/ball-repo";
import { getDb } from "@/lib/db";

const scriptFor = (cycle: number) => ((cycle - 1) % 3) + 1;

describe("over scoring and commentary", () => {
  beforeEach(() => {
    db.inserted.length = 0;
    db.insertError = null;
    scoreOver.mockClear();
  });

  it("scores an over once, on its last legal ball, even when it opens with a wide", async () => {
    // Find an over in which the first delivery is illegal.
    let found: { cycle: number; index: number } | undefined;
    for (let cycle = 2; !found && cycle < 30; cycle++) {
      const balls = generateInningsScript(scriptFor(cycle), 1, null, cycle);
      const index = balls.findIndex((b, i) => i > 0 && b.overNo !== balls[i - 1].overNo && b.ballNo === 0);
      if (index > 0) found = { cycle, index };
    }
    const { cycle, index } = found!;
    const step = async (deliveryIndex: number) => {
      db.match = { id: "demo", cycle, innings: 1, scriptId: scriptFor(cycle), deliveryIndex };
      scoreOver.mockClear();
      await stepMatch("demo");
      return scoreOver.mock.calls.length;
    };
    expect(await step(index - 1)).toBe(1);
    expect(await step(index)).toBe(0);
  });

  it("stores commentary that names the bowler of the actual ball in later cycles", async () => {
    for (const deliveryIndex of [0, 10, 40]) {
      const cursor = { cycle: 5, innings: 1, script_id: 2, delivery_index: deliveryIndex };
      const { ball } = resolveNextDelivery(cursor);
      db.match = { id: "demo", cycle: 5, innings: 1, scriptId: 2, deliveryIndex };
      await stepMatch("demo");
      expect(db.inserted.at(-1)?.commentary).toContain(ball.bowler);
    }
  });
});

describe("database errors", () => {
  it("reads the Postgres code through Drizzle's wrapper", () => {
    const pg = Object.assign(new Error("dup"), { code: "23505" });
    expect(pgErrorCode(new DrizzleQueryError("insert", [], pg))).toBe("23505");
    expect(pgErrorCode(pg)).toBe("23505");
    expect(pgErrorCode(new Error("x"))).toBeUndefined();
  });

  it("answers 404 when chatting to an unknown match", async () => {
    resetRateLimits();
    db.insertError = new DrizzleQueryError("insert", [], Object.assign(new Error("fk"), { code: "23503" }));
    const token = await signToken({ id: "u1", email: "f@e.com", name: "Fan", role: "fan" });
    const res = await postChat(
      new Request("http://localhost/x", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ text: "hi" }) }),
      { params: Promise.resolve({ id: "nope" }) },
    );
    expect(res.status).toBe(404);
  });
});

describe("ask", () => {
  it("refuses figures for a bowler who has not bowled", async () => {
    db.rows = [];
    const ctx = { matchId: "demo", cycle: 1, innings: 1, overNo: 1, bowler: "B" };
    expect(await queryBowlerFigures(getDb(), ctx, "Shane Warne")).toBe(ASK_REFUSAL);
  });

  it("routes named players to themselves without an LLM", () => {
    expect(keywordRoute("How many runs has Virat Kohli scored?")).toEqual({ intent: "batter", entity: "Virat Kohli" });
    expect(keywordRoute("How many wickets has Pat Cummins taken?")).toEqual({ intent: "bowler_figures", entity: "Pat Cummins" });
    expect(keywordRoute("What are Shane Warne's figures?")).toEqual({ intent: "bowler_figures", entity: "Shane Warne" });
    expect(keywordRoute("what are the bowler's figures?")).toEqual({ intent: "bowler_figures" });
    expect(keywordRoute("How many wickets have been taken?")).toEqual({ intent: "wickets" });
    expect(keywordRoute("How many runs have been scored?")).toEqual({ intent: "score" });
    expect(keywordRoute("Who has the most runs?")).toEqual({ intent: "top_scorer" });
    expect(keywordRoute("has it rained?")).toEqual({ intent: "unknown" });
  });
});

describe("realtime", () => {
  it("asks for a resync on a gap instead of closing the socket", () => {
    const onGap = vi.fn();
    const close = vi.fn();
    handleMatchWsMessage(JSON.stringify({ type: "ball", seq: 9, ball: { seq: 9 } }), { close } as never, {
      applyBall: () => "gap", setBallCommentary: vi.fn(), addChatMessage: vi.fn(), setSummary: vi.fn(), getLastSeq: () => 1, onGap,
    });
    expect(onGap).toHaveBeenCalledOnce();
    expect(close).not.toHaveBeenCalled();
  });

  it("merges refetched details without dropping newer chat or known values", () => {
    const store = useMatchStore.getState();
    store.reset();
    const msg = (id: string, t: string) => ({ id, user_name: "A", text: id, created_at: t });
    store.addChatMessage(msg("live", "2026-01-01T00:00:09Z"));
    store.setDetails({ title: "A vs B", conditions: null, summary: null, chat: [msg("old", "2026-01-01T00:00:01Z")] });
    store.setDetails({ title: null, conditions: null, summary: null, chat: null });
    expect(useMatchStore.getState().title).toBe("A vs B");
    expect(useMatchStore.getState().chatMessages.map((m) => m.id)).toEqual(["old", "live"]);
  });
});
