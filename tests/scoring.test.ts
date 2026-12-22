import { describe, expect, it } from "vitest";
import { bucketForRuns, scorePrediction } from "@/lib/scoring";

describe("lib/scoring", () => {
  it("maps runs to buckets correctly", () => {
    expect(bucketForRuns(0)).toBe("0-5");
    expect(bucketForRuns(5)).toBe("0-5");
    expect(bucketForRuns(6)).toBe("6-10");
    expect(bucketForRuns(10)).toBe("6-10");
    expect(bucketForRuns(11)).toBe("11+");
  });

  it("awards 10 for exact, 3 for neighbour, 0 otherwise", () => {
    expect(scorePrediction("0-5", 4)).toBe(10);
    expect(scorePrediction("0-5", 8)).toBe(3);
    expect(scorePrediction("0-5", 15)).toBe(0);

    expect(scorePrediction("6-10", 7)).toBe(10);
    expect(scorePrediction("6-10", 2)).toBe(3);
    expect(scorePrediction("6-10", 12)).toBe(3);

    expect(scorePrediction("11+", 18)).toBe(10);
    expect(scorePrediction("11+", 9)).toBe(3);
    expect(scorePrediction("11+", 3)).toBe(0);
  });
});
