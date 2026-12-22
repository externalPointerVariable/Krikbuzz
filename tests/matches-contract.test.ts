import { describe, expect, it, vi } from "vitest";
import type { QueryResult, QueryResultRow } from "pg";
import { setQueryRunner } from "@/lib/db";

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return { ...actual, connection: vi.fn(async () => {}) };
});
import { GET as listMatches } from "@/app/api/matches/route";
import { GET as getMatch } from "@/app/api/matches/[id]/route";
import { GET as getBalls } from "@/app/api/matches/[id]/balls/route";

describe("GET /api/matches & /balls contract", () => {
  it("returns matches, match snapshot, 404 for missing, and balls?since=N", async () => {
    const match = { id: "demo", title: "Demo", status: "live", cycle: 1, innings: 1, last_seq: 2 };
    const balls = [
      { match_id: "demo", seq: 1, runs_bat: 1 },
      { match_id: "demo", seq: 2, runs_bat: 4 },
    ];

    setQueryRunner(async <T extends QueryResultRow>(text: string, params: unknown[] = []) => {
      if (text.includes("FROM matches WHERE id")) {
        const rows = params[0] === "demo" ? [match] : [];
        return { rows, rowCount: rows.length } as unknown as QueryResult<T>;
      }
      if (text.includes("FROM matches")) {
        return { rows: [match], rowCount: 1 } as unknown as QueryResult<T>;
      }
      if (text.includes("FROM balls") && text.includes("seq > $2")) {
        const since = params[1] as number;
        const rows = balls.filter((b) => b.seq > since);
        return { rows, rowCount: rows.length } as unknown as QueryResult<T>;
      }
      if (text.includes("FROM balls")) {
        return { rows: [balls[1]], rowCount: 1 } as unknown as QueryResult<T>;
      }
      return { rows: [], rowCount: 0 } as unknown as QueryResult<T>;
    });

    const mRes = await listMatches();
    expect(mRes.status).toBe(200);
    expect((await mRes.json()).matches).toHaveLength(1);

    const dRes = await getMatch(new Request("http://localhost/api/matches/demo"), {
      params: Promise.resolve({ id: "demo" }),
    });
    expect(dRes.status).toBe(200);
    expect((await dRes.json()).latestBall.seq).toBe(2);

    const missing = await getMatch(new Request("http://localhost/api/matches/nope"), {
      params: Promise.resolve({ id: "nope" }),
    });
    expect(missing.status).toBe(404);

    const bRes = await getBalls(new Request("http://localhost/api/matches/demo/balls?since=1"), {
      params: Promise.resolve({ id: "demo" }),
    });
    expect(bRes.status).toBe(200);
    expect((await bRes.json()).balls).toEqual([{ match_id: "demo", seq: 2, runs_bat: 4 }]);
  });
});
