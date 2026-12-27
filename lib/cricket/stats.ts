import { isLegalDelivery } from "./engine";
import type { ExtraType } from "./types";

export interface StatBallInput {
  cycle?: number;
  innings: number;
  over_no?: number;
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
  maidens: number;
  runsConceded: number;
  wickets: number;
}

export function formatOvers(legalBalls: number): string {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
}

export function computeInningsStats(balls: StatBallInput[], innings: number, cycle?: number) {
  const batters: Record<string, BatterStat> = {};
  const bowlers: Record<string, BowlerStat> = {};
  const overs = new Map<string, { bowler: string; legal: number; runs: number }>();
  let totalLegal = 0;

  for (const b of balls) {
    if (b.innings !== innings) continue;
    if (cycle !== undefined && b.cycle !== cycle) continue;
    const bat = (batters[b.striker] ??= { runs: 0, balls: 0, fours: 0, sixes: 0 });
    bat.runs += b.runs_bat;
    if (b.extra_type !== "wide") bat.balls += 1;
    if (b.runs_bat === 4) bat.fours += 1;
    if (b.runs_bat === 6) bat.sixes += 1;

    const bowl = (bowlers[b.bowler] ??= { legalBalls: 0, maidens: 0, runsConceded: 0, wickets: 0 });
    const legal = isLegalDelivery(b.extra_type as ExtraType);
    const overNo = b.over_no ?? Math.floor(totalLegal / 6) + 1;
    if (legal) {
      bowl.legalBalls += 1;
      totalLegal += 1;
    }
    const isBye = b.extra_type === "bye" || b.extra_type === "legbye";
    const conceded = isBye ? 0 : b.runs_bat + b.extra_runs;
    bowl.runsConceded += conceded;
    if (b.wicket_type && b.wicket_type !== "runout") bowl.wickets += 1;

    const key = `${b.bowler}:${overNo}`;
    const ov = overs.get(key) ?? { bowler: b.bowler, legal: 0, runs: 0 };
    ov.legal += legal ? 1 : 0;
    ov.runs += conceded;
    overs.set(key, ov);
  }

  for (const ov of overs.values()) {
    if (ov.legal === 6 && ov.runs === 0) bowlers[ov.bowler].maidens += 1;
  }
  return { batters, bowlers };
}
