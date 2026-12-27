import { describe, expect, it } from "vitest";
import { callLlm } from "@/lib/llm";
import { hasOnlyAllowedNumbers, templateCommentary, validateCommentaryNumbers } from "@/lib/commentary";

const sampleBall = {
  over_no: 4,
  ball_no: 2,
  striker: "MM Batter 1",
  bowler: "CC Bowler 2",
  runs_bat: 4,
  extra_runs: 0,
  extra_type: null,
  wicket_type: null,
  score: { runs: 32, wickets: 1, legalBalls: 20, runRate: 9.6, target: null },
};

describe("Phase 5 AI commentary & LLM fallback", () => {
  it("accepts commentary with valid ball-fact numbers and rejects invented numbers", () => {
    expect(validateCommentaryNumbers("CRACKING 4! MM Batter 1 takes the score to 32.", sampleBall)).toBe(true);
    expect(validateCommentaryNumbers("MM Batter 1 hits a boundary for 4 runs!", sampleBall)).toBe(true);
    expect(validateCommentaryNumbers("Huge 6 by MM Batter 1 to reach 99!", sampleBall)).toBe(false);
    expect(validateCommentaryNumbers("That was a 145 kmph rocket!", sampleBall)).toBe(false);
    expect(validateCommentaryNumbers("4.2: MM Batter 1 drives for 4!", sampleBall)).toBe(true);
    expect(validateCommentaryNumbers("5.2: MM Batter 1 drives for 4!", sampleBall)).toBe(false);
    expect(hasOnlyAllowedNumbers("Innings 1 ended at 165/6.", new Set(["1", "165", "6"]))).toBe(true);
    expect(hasOnlyAllowedNumbers("Innings 1 ended at 180/6.", new Set(["1", "165", "6"]))).toBe(false);
  });

  it("falls back cleanly when API keys are missing", async () => {
    const prevGroq = process.env.GROQ_API_KEY;
    const prevGem = process.env.GEMINI_API_KEY;
    delete process.env.GROQ_API_KEY;
    delete process.env.GEMINI_API_KEY;

    const res = await callLlm("Describe this ball", "Be brief");
    expect(res).toBeNull();
    expect(templateCommentary(sampleBall)).toContain("MM Batter 1");

    if (prevGroq) process.env.GROQ_API_KEY = prevGroq;
    if (prevGem) process.env.GEMINI_API_KEY = prevGem;
  });
});
