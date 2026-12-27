import { describe, expect, it, vi } from "vitest";

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return { ...actual, connection: vi.fn(async () => {}) };
});

const match = { id: "demo", title: "Demo", status: "live", cycle: 1, innings: 1, currentOver: 1, scriptId: 1, deliveryIndex: 0, lastSeq: 2, simRunning: false };
const ballRows = [
  { matchId: "demo", seq: 1, overNo: 1, ballNo: 1, nonStriker: "B", runsBat: 1, extraRuns: 0, extraType: null, wicketType: null },
  { matchId: "demo", seq: 2, overNo: 1, ballNo: 2, nonStriker: "B", runsBat: 4, extraRuns: 0, extraType: null, wicketType: null },
];

let tableIdx = 0;
vi.mock("@/lib/db", () => ({
  getDb: () => ({
    select: () => ({
      from: (tbl: unknown) => {
        const isMatches = String((tbl as { [k: symbol]: string })?.[Symbol.for("drizzle:Name")] || "").includes("matches") || (tableIdx++ % 2 === 0 && false);
        const chain = {
          where: () => chain,
          orderBy: () => {
            const arr = isMatches ? [match] : [ballRows[1]];
            return Object.assign(Promise.resolve(isMatches ? [match] : [ballRows[1]]), {
              limit: async () => arr,
            });
          },
          limit: async () => (isMatches ? [match] : [ballRows[1]]),
        };
        return chain;
      },
    }),
  }),
}));

import { GET as listMatches } from "@/app/api/matches/route";
import { GET as getMatch } from "@/app/api/matches/[id]/route";
import { GET as getBalls } from "@/app/api/matches/[id]/balls/route";

describe("GET /api/matches & /balls contract", () => {
  it("returns matches, match snapshot, and balls?since=N", async () => {
    const mRes = await listMatches();
    expect(mRes.status).toBe(200);
    expect((await mRes.json()).matches).toHaveLength(1);

    const dRes = await getMatch(new Request("http://localhost/api/matches/demo"), {
      params: Promise.resolve({ id: "demo" }),
    });
    expect(dRes.status).toBe(200);
    expect((await dRes.json()).conditions.stadium.name.length).toBeGreaterThan(3);

    const bRes = await getBalls(new Request("http://localhost/api/matches/demo/balls?since=0"), {
      params: Promise.resolve({ id: "demo" }),
    });
    expect(bRes.status).toBe(200);
    expect((await bRes.json()).balls).toHaveLength(1);
  });
});
