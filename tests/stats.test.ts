import { describe, expect, it } from "vitest";
import { computeInningsStats, formatOvers } from "@/lib/cricket/stats";

describe("lib/cricket/stats", () => {
  it("computes batter & bowler figures respecting extras and run-outs", () => {
    const balls = [
      { innings: 1, striker: "A", bowler: "B1", runs_bat: 4, extra_runs: 0, extra_type: null, wicket_type: null },
      { innings: 1, striker: "A", bowler: "B1", runs_bat: 0, extra_runs: 1, extra_type: "wide", wicket_type: null },
      { innings: 1, striker: "A", bowler: "B1", runs_bat: 0, extra_runs: 2, extra_type: "bye", wicket_type: null },
      { innings: 1, striker: "A", bowler: "B1", runs_bat: 1, extra_runs: 1, extra_type: "noball", wicket_type: null },
      { innings: 1, striker: "A", bowler: "B1", runs_bat: 0, extra_runs: 0, extra_type: null, wicket_type: "runout" },
      { innings: 1, striker: "C", bowler: "B1", runs_bat: 6, extra_runs: 0, extra_type: null, wicket_type: null },
      { innings: 1, striker: "C", bowler: "B1", runs_bat: 0, extra_runs: 0, extra_type: null, wicket_type: "bowled" },
      { innings: 2, striker: "X", bowler: "B2", runs_bat: 2, extra_runs: 0, extra_type: null, wicket_type: null },
    ];

    const stats = computeInningsStats(balls, 1);
    expect(stats.batters.A).toEqual({ runs: 5, balls: 4, fours: 1, sixes: 0 });
    expect(stats.batters.C).toEqual({ runs: 6, balls: 2, fours: 0, sixes: 1 });
    expect(stats.batters.X).toBeUndefined();
    expect(stats.bowlers.B1).toEqual({ legalBalls: 5, runsConceded: 13, wickets: 1 });
    expect(formatOvers(5)).toBe("0.5");
    expect(formatOvers(6)).toBe("1.0");
  });
});
