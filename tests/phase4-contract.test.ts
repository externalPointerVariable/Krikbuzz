import { beforeEach, describe, expect, it, vi } from "vitest";
import { signToken } from "@/lib/auth/jwt";
import { resetRateLimits } from "@/lib/ratelimit";

let predResult: { status: 201 | 409 | 404; error?: string } = { status: 201 };

vi.mock("@/server/prediction-repo", () => ({
  placePrediction: vi.fn(async () => predResult),
  getLeaderboard: vi.fn(async () => [{ user_id: "u1", name: "Fan 1", total_points: 13, exact_picks: 1 }]),
}));

vi.mock("@/lib/db", () => ({
  getDb: () => ({
    insert: () => ({
      values: () => ({
        returning: async () => [{ id: "m1", matchId: "demo", userId: "u1", text: "Six!", createdAt: "2026-01-01" }],
      }),
    }),
  }),
}));

import { POST as postPrediction } from "@/app/api/matches/[id]/predictions/route";
import { GET as getLeaderboard } from "@/app/api/matches/[id]/leaderboard/route";
import { POST as postChat } from "@/app/api/matches/[id]/chat/route";

const req = (url: string, body: unknown, token?: string) =>
  new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });

describe("Phase 4 Predictions & Chat contract", () => {
  beforeEach(() => resetRateLimits());

  it("handles prediction 401, 201, and 409 (duplicate or started over)", async () => {
    const ctx = { params: Promise.resolve({ id: "demo" }) };
    expect((await postPrediction(req("http://localhost/api/matches/demo/predictions", { innings: 1, over: 2, bucket: "6-10" }), ctx)).status).toBe(401);

    const token = await signToken({ id: "u1", email: "f@e.com", name: "Fan", role: "fan" });
    predResult = { status: 201 };
    expect((await postPrediction(req("http://localhost/api/matches/demo/predictions", { innings: 1, over: 2, bucket: "6-10" }, token), ctx)).status).toBe(201);

    predResult = { status: 409, error: "Over already started or duplicate pick" };
    expect((await postPrediction(req("http://localhost/api/matches/demo/predictions", { innings: 1, over: 2, bucket: "6-10" }, token), ctx)).status).toBe(409);

    const lb = await getLeaderboard(new Request("http://localhost/api/matches/demo/leaderboard"), ctx);
    expect(lb.status).toBe(200);
    expect((await lb.json()).leaderboard).toHaveLength(1);
  });

  it("enforces chat 422 abusive and 429 on 6th message in 10s", async () => {
    const ctx = { params: Promise.resolve({ id: "demo" }) };
    const token = await signToken({ id: "u1", email: "f@e.com", name: "Fan", role: "fan" });

    expect((await postChat(req("http://localhost/api/matches/demo/chat", { text: "chutiya" }, token), ctx)).status).toBe(422);

    resetRateLimits();
    for (let i = 0; i < 5; i++) {
      const res = await postChat(req("http://localhost/api/matches/demo/chat", { text: `Shot ${i}!` }, token), ctx);
      expect(res.status).toBe(201);
      if (i === 0) {
        const { message } = await res.json();
        expect(message).toMatchObject({ match_id: "demo", user_id: "u1", user_name: "Fan", created_at: "2026-01-01" });
      }
    }
    expect((await postChat(req("http://localhost/api/matches/demo/chat", { text: "6th msg" }, token), ctx)).status).toBe(429);
  });
});
