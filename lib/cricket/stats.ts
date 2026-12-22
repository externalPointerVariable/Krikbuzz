import { isLegalDelivery } from "./engine";
import type { ExtraType } from "./types";

export interface StatBallInput {
  innings: number;
  striker: string;
  bowler: string;
  runs_bat: number;
  extra_runs: number;
  extra_type: string | null;
  wicket_type: string | null;
}

export interface BatterStat {
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
}

export interface BowlerStat {
  legalBalls: number;
  runsConceded: number;
  wickets: number;
}

export function formatOvers(legalBalls: number): string {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
}

export function computeInningsStats(balls: StatBallInput[], innings: number) {
  const batters: Record<string, BatterStat> = {};
  const bowlers: Record<string, BowlerStat> = {};

  for (const b of balls) {
    if (b.innings !== innings) continue;
    const bat = (batters[b.striker] ??= { runs: 0, balls: 0, fours: 0, sixes: 0 });
    bat.runs += b.runs_bat;
    if (b.extra_type !== "wide") bat.balls += 1;
    if (b.runs_bat === 4) bat.fours += 1;
    if (b.runs_bat === 6) bat.sixes += 1;

    const bowl = (bowlers[b.bowler] ??= { legalBalls: 0, runsConceded: 0, wickets: 0 });
    if (isLegalDelivery(b.extra_type as ExtraType)) bowl.legalBalls += 1;
    const isBye = b.extra_type === "bye" || b.extra_type === "legbye";
    if (!isBye) bowl.runsConceded += b.runs_bat + b.extra_runs;
    if (b.wicket_type && b.wicket_type !== "runout") bowl.wickets += 1;
  }

  return { batters, bowlers };
}
