import { beforeEach, describe, expect, it } from "vitest";
import { useMatchStore, type BallRecord } from "@/lib/stores/match-store";

const makeBall = (seq: number): BallRecord => ({
  seq,
  innings: 1,
  striker: "A",
  non_striker: "B",
  bowler: "C",
  runs_bat: 1,
  extra_runs: 0,
  extra_type: null,
  wicket_type: null,
  score: { runs: seq, wickets: 0, legalBalls: seq, runRate: 6, target: null },
});

describe("lib/stores/match-store", () => {
  beforeEach(() => useMatchStore.getState().reset());

  it("ignores duplicate or stale seq and detects gaps", () => {
    const store = useMatchStore.getState();
    store.setSnapshot("Demo Match", [makeBall(1), makeBall(2)]);
    expect(useMatchStore.getState().lastSeq).toBe(2);

    expect(store.applyBall(makeBall(2))).toBe("ignored");
    expect(store.applyBall(makeBall(1))).toBe("ignored");
    expect(useMatchStore.getState().balls).toHaveLength(2);

    expect(store.applyBall(makeBall(3))).toBe("applied");
    expect(useMatchStore.getState().lastSeq).toBe(3);

    expect(store.applyBall(makeBall(5))).toBe("gap");
    expect(useMatchStore.getState().lastSeq).toBe(3);
  });
});
