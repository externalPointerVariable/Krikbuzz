export const BUCKETS = ["0-5", "6-10", "11+"] as const;
export type Bucket = (typeof BUCKETS)[number];

export function bucketForRuns(runs: number): Bucket {
  if (runs <= 5) return "0-5";
  if (runs <= 10) return "6-10";
  return "11+";
}

export function scorePrediction(pick: Bucket, runs: number): 10 | 3 | 0 {
  const actual = bucketForRuns(runs);
  if (pick === actual) return 10;
  const pickIdx = BUCKETS.indexOf(pick);
  const actualIdx = BUCKETS.indexOf(actual);
  return Math.abs(pickIdx - actualIdx) === 1 ? 3 : 0;
}

export function getNextPredictableOver(legalBalls?: number): number {
  if (legalBalls === undefined) return 1;
  if (legalBalls === 0) return 2;
  if (legalBalls % 6 === 0) return Math.min(20, legalBalls / 6 + 1);
  return Math.min(20, Math.floor(legalBalls / 6) + 2);
}
