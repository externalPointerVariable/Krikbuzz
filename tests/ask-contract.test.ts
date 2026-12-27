import { beforeEach, describe, expect, it, vi } from "vitest";
import { signToken } from "@/lib/auth/jwt";
import { ASK_REFUSAL } from "@/lib/ask-intents";
import { resetRateLimits } from "@/lib/ratelimit";

vi.mock("@/server/ask-queries", () => ({
  getMatchSeq: vi.fn(async () => 42),
  runAskIntent: vi.fn(async (_matchId: string, intent: string, entity?: string) => {
    const map: Record<string, string> = {
      score: "Score is 128/3 in 14.2 overs.",
      run_rate: "Current run rate is 8.93.",
      target: "Target is 175.",
      top_scorer: "Top scorer is MM Batter 1 with 54 runs.",
      batter: `${entity || "MM Batter 1"} has 54 runs off 32 balls.`,
      bowler_figures: "CC Bowler 1: 3.0-24-2.",
      last_over: "Last over yielded 11 runs.",
      wickets: "3 wickets have fallen.",
    };
    return map[intent] ?? ASK_REFUSAL;
  }),
}));

import { POST as askPost } from "@/app/api/matches/[id]/ask/route";

const makeReq = (question: string, token: string) =>
  new Request("http://localhost/api/matches/demo/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ question }),
  });

describe("Phase 5 Ask endpoint contract", () => {
  beforeEach(() => resetRateLimits());

  it("answers match questions with SQL-derived numbers and refuses unknown ones", async () => {
    const token = await signToken({ id: "u1", email: "f@e.com", name: "Fan", role: "fan" });
    const ctx = { params: Promise.resolve({ id: "demo" }) };

    const validCases: Array<[string, string]> = [
      ["What is the current score?", "128/3"],
      ["What is the run rate?", "8.93"],
      ["What is the target?", "175"],
      ["Who is the top scorer?", "54"],
      ["How many runs has MM Batter 1 scored?", "54"],
      ["What are the bowler figures?", "3.0-24-2"],
      ["How many runs in the last over?", "11"],
      ["How many wickets have fallen?", "3 wickets"],
    ];

    for (const [q, expected] of validCases) {
      const res = await askPost(makeReq(q, token), ctx);
      expect(res.status).toBe(200);
      expect((await res.json()).answer).toContain(expected);
    }

    for (const q of ["Who will win?", "What did Kohli score last year?"]) {
      const res = await askPost(makeReq(q, token), ctx);
      expect(res.status).toBe(200);
      expect((await res.json()).answer).toBe(ASK_REFUSAL);
    }
  });
});
