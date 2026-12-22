import { describe, expect, it, vi } from "vitest";
import { getMatchBus } from "@/server/bus";

const queries: Array<{ sql: string; params?: unknown[] }> = [];
const mockClient = {
  query: vi.fn(async (sql: string, params?: unknown[]) => {
    queries.push({ sql, params });
    if (sql.includes("FOR UPDATE")) {
      return {
        rows: [{ id: "demo", cycle: 5, innings: 1, script_id: 1, delivery_index: 0 }],
      };
    }
    if (sql.includes("RETURNING last_seq")) return { rows: [{ last_seq: 42 }] };
    if (sql.includes("INSERT INTO balls")) {
      return { rows: [{ match_id: "demo", seq: 42, cycle: 5 }] };
    }
    return { rows: [] };
  }),
  release: vi.fn(),
};

vi.mock("@/lib/db", () => ({
  getPool: () => ({ connect: async () => mockClient }),
}));

import { stepMatch } from "@/server/ball-repo";

describe("server/ball-repo stepMatch", () => {
  it("commits transaction, prunes old cycles > 4, and publishes after COMMIT", async () => {
    queries.length = 0;
    const events: string[] = [];
    const listener = (ev: { type: string; seq?: number }) => {
      events.push(`${ev.type}:${ev.seq}`);
      expect(queries.some((q) => q.sql === "COMMIT")).toBe(true);
    };
    getMatchBus().on("match:demo", listener);

    const row = await stepMatch("demo");
    getMatchBus().off("match:demo", listener);

    expect(row).toEqual({ match_id: "demo", seq: 42, cycle: 5 });
    expect(events).toEqual(["ball:42"]);
    expect(queries.some((q) => q.sql.includes("DELETE FROM balls") && q.params?.[1] === 1)).toBe(true);
  });
});
