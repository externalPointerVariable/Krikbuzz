export type ExtraType = "wide" | "noball" | "bye" | "legbye" | null;

export interface ScoreSnapshot {
  runs: number;
  wickets: number;
  legalBalls: number;
  runRate: number;
  target: number | null;
}

export interface DeliveryInput {
  striker: string;
  nonStriker: string;
  bowler: string;
  runsBat: number;
  extraRuns: number;
  extraType: ExtraType;
  wicketType: string | null;
  playerOut: string | null;
}

export interface InningsState {
  score: ScoreSnapshot;
  striker: string;
  nonStriker: string;
  battingOrder: string[];
  nextBatterIdx: number;
  inningsOver: boolean;
  overEnded: boolean;
}

