import { describe, expect, it } from "vitest";
import { computeInningsStats, formatOvers } from "@/lib/cricket/stats";

describe("lib/cricket/stats", () => {
  it("computes batter & bowler figures respecting extras, run-outs, and maidens", () => {
    const balls = [
      { innings: 1, over_no: 1, striker: "A", bowler: "B1", runs_bat: 4, extra_runs: 0, extra_type: null, wicket_type: null },
      { innings: 1, over_no: 1, striker: "A", bowler: "B1", runs_bat: 0, extra_runs: 1, extra_type: "wide", wicket_type: null },
      { innings: 1, over_no: 1, striker: "A", bowler: "B1", runs_bat: 0, extra_runs: 2, extra_type: "bye", wicket_type: null },
      { innings: 1, over_no: 1, striker: "A", bowler: "B1", runs_bat: 1, extra_runs: 1, extra_type: "noball", wicket_type: null },
      { innings: 1, over_no: 1, striker: "A", bowler: "B1", runs_bat: 0, extra_runs: 0, extra_type: null, wicket_type: "runout" },
      { innings: 1, over_no: 1, striker: "C", bowler: "B1", runs_bat: 6, extra_runs: 0, extra_type: null, wicket_type: null },
      { innings: 1, over_no: 1, striker: "C", bowler: "B1", runs_bat: 0, extra_runs: 0, extra_type: null, wicket_type: "bowled" },
      { innings: 1, over_no: 2, striker: "C", bowler: "B2", runs_bat: 0, extra_runs: 0, extra_type: null, wicket_type: null },
      { innings: 1, over_no: 2, striker: "C", bowler: "B2", runs_bat: 0, extra_runs: 0, extra_type: null, wicket_type: null },
      { innings: 1, over_no: 2, striker: "C", bowler: "B2", runs_bat: 0, extra_runs: 1, extra_type: "bye", wicket_type: null },
      { innings: 1, over_no: 2, striker: "C", bowler: "B2", runs_bat: 0, extra_runs: 0, extra_type: null, wicket_type: null },
      { innings: 1, over_no: 2, striker: "C", bowler: "B2", runs_bat: 0, extra_runs: 0, extra_type: null, wicket_type: null },
      { innings: 1, over_no: 2, striker: "C", bowler: "B2", runs_bat: 0, extra_runs: 0, extra_type: null, wicket_type: null },
    ];

    const stats = computeInningsStats(balls, 1);
    expect(stats.batters.A).toEqual({ runs: 5, balls: 4, fours: 1, sixes: 0 });
    expect(stats.bowlers.B1).toEqual({ legalBalls: 5, maidens: 0, runsConceded: 13, wickets: 1 });
    expect(stats.bowlers.B2).toEqual({ legalBalls: 6, maidens: 1, runsConceded: 0, wickets: 0 });
    expect(formatOvers(6)).toBe("1.0");
  });

  it("scopes stats to the requested cycle so prior cycles do not bleed", () => {
    const balls = [
      { cycle: 1, innings: 1, over_no: 1, striker: "A", bowler: "B1", runs_bat: 6, extra_runs: 0, extra_type: null, wicket_type: null },
      { cycle: 2, innings: 1, over_no: 1, striker: "A", bowler: "B1", runs_bat: 2, extra_runs: 0, extra_type: null, wicket_type: null },
    ];
    const stats = computeInningsStats(balls, 1, 2);
    expect(stats.batters.A).toEqual({ runs: 2, balls: 1, fours: 0, sixes: 0 });
    expect(stats.bowlers.B1.runsConceded).toBe(2);
  });
});
