import { describe, expect, it } from "vitest";
import { applyDelivery, createInitialInningsState } from "@/lib/cricket";

const baseDelivery = {
  striker: "A. Sharma",
  nonStriker: "V. Kohli",
  bowler: "M. Starc",
  runsBat: 0,
  extraRuns: 0,
  extraType: null as null,
  wicketType: null as null,
  playerOut: null as null,
};

describe("lib/cricket applyDelivery", () => {
  it("handles dot, single strike rotation, and boundary", () => {
    let s = createInitialInningsState(["A. Sharma", "V. Kohli", "S. Gill"], null);
    s = applyDelivery(s, { ...baseDelivery, runsBat: 1 });
    expect(s.score.runs).toBe(1);
    expect(s.score.legalBalls).toBe(1);
    expect(s.striker).toBe("V. Kohli");
    expect(s.nonStriker).toBe("A. Sharma");

    s = applyDelivery(s, { ...baseDelivery, striker: s.striker, nonStriker: s.nonStriker, runsBat: 4 });
    expect(s.score.runs).toBe(5);
    expect(s.score.legalBalls).toBe(2);
    expect(s.score.runRate).toBe(15);
    expect(s.striker).toBe("V. Kohli");
  });

  it("handles wides and no-balls without incrementing legalBalls", () => {
    let s = createInitialInningsState(["A. Sharma", "V. Kohli", "S. Gill"], null);
    s = applyDelivery(s, { ...baseDelivery, extraType: "wide", extraRuns: 1 });
    expect(s.score.runs).toBe(1);
    expect(s.score.legalBalls).toBe(0);
    expect(s.score.runRate).toBe(0);

    s = applyDelivery(s, { ...baseDelivery, extraType: "noball", extraRuns: 1, runsBat: 4 });
    expect(s.score.runs).toBe(6);
    expect(s.score.legalBalls).toBe(0);
  });

  it("handles byes and legbyes as legal balls with strike rotation", () => {
    let s = createInitialInningsState(["A. Sharma", "V. Kohli", "S. Gill"], null);
    s = applyDelivery(s, { ...baseDelivery, extraType: "bye", extraRuns: 1 });
    expect(s.score.runs).toBe(1);
    expect(s.score.legalBalls).toBe(1);
    expect(s.striker).toBe("V. Kohli");
  });

  it("rotates strike at over end (6 legal balls)", () => {
    let s = createInitialInningsState(["A. Sharma", "V. Kohli", "S. Gill"], null);
    for (let i = 0; i < 6; i++) {
      s = applyDelivery(s, { ...baseDelivery, striker: s.striker, nonStriker: s.nonStriker });
    }
    expect(s.score.legalBalls).toBe(6);
    expect(s.overEnded).toBe(true);
    expect(s.striker).toBe("V. Kohli");
    expect(s.nonStriker).toBe("A. Sharma");
  });

  it("handles wickets, run-outs, all out (10 wickets), and chase won", () => {
    const order = Array.from({ length: 11 }, (_, i) => `P${i + 1}`);
    let s = createInitialInningsState(order, null);
    s = applyDelivery(s, { ...baseDelivery, wicketType: "runout", playerOut: "P1" });
    expect(s.score.wickets).toBe(1);
    expect(s.striker).toBe("P3");

    for (let i = 0; i < 9; i++) {
      s = applyDelivery(s, {
        ...baseDelivery,
        striker: s.striker,
        nonStriker: s.nonStriker,
        wicketType: "bowled",
        playerOut: s.striker,
      });
    }
    expect(s.score.wickets).toBe(10);
    expect(s.inningsOver).toBe(true);

    let chase = createInitialInningsState(order, 10);
    chase = applyDelivery(chase, { ...baseDelivery, runsBat: 6 });
    expect(chase.inningsOver).toBe(false);
    chase = applyDelivery(chase, { ...baseDelivery, runsBat: 4 });
    expect(chase.score.runs).toBe(10);
    expect(chase.inningsOver).toBe(true);
  });
});

