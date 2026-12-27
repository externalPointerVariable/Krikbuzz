import rulesData from "../../data/cricket_rules.json";
import type { MatchConditions } from "./conditions";
import type { TeamRoster } from "./rosters";
import type { ExtraType } from "./types";

const MAX_BOWLER_OVERS = rulesData.other_key_rules.max_overs_per_bowler_t20;

export function pickBowler(
  bowling: TeamRoster,
  overNo: number,
  oversUsed: Map<string, number>,
  prev: string,
) {
  const pool = overNo <= 6 || overNo >= 16 ? bowling.paceBowlers : bowling.spinBowlers;
  const underQuota = (list: string[]) => list.filter((b) => (oversUsed.get(b) ?? 0) < MAX_BOWLER_OVERS && b !== prev);
  const candidates = underQuota(pool);
  const list = candidates.length > 0 ? candidates : underQuota(bowling.bowlers);
  return (list.length > 0 ? list : bowling.bowlers)[(overNo - 1) % Math.max(1, list.length)];
}

export function pickOutcome(
  rand: () => number,
  overNo: number,
  innings: number,
  freeHit: boolean,
  cond: MatchConditions,
) {
  const r = rand();
  const dewExtra = innings === 2 && cond.dewFactor === "High" ? 0.015 : 0;
  if (r < 0.04 + dewExtra) return { runsBat: 0, extraRuns: 1, extraType: "wide" as ExtraType, wicket: null };
  if (r < 0.055 + dewExtra) return { runsBat: 1, extraRuns: 1, extraType: "noball" as ExtraType, wicket: null };
  if (r < 0.07 + dewExtra) return { runsBat: 0, extraRuns: 1, extraType: "bye" as ExtraType, wicket: null };

  const pitchWkt = cond.stadium.pitch_type === "pace" && overNo <= 6 ? 0.02 : cond.stadium.pitch_type === "spin" && overNo > 6 && overNo < 16 ? 0.02 : 0;
  const humidWkt = cond.humidityPct > 72 && overNo <= 6 ? 0.01 : 0;
  const wktCut = freeHit ? 0.075 + dewExtra : (overNo >= 16 ? 0.145 : 0.115) + pitchWkt + humidWkt;
  if (r < wktCut) return { runsBat: 0, extraRuns: 0, extraType: null, wicket: freeHit ? "runout" : "caught" };

  const batBoost = cond.stadium.pitch_type === "batting" || (innings === 2 && cond.dewFactor === "High") ? -0.05 : 0;
  const dotCut = (overNo <= 6 ? 0.36 : overNo >= 16 ? 0.28 : 0.42) + batBoost;
  if (r < dotCut) return { runsBat: 0, extraRuns: 0, extraType: null, wicket: null };
  if (r < 0.70 + batBoost * 0.5) return { runsBat: 1, extraRuns: 0, extraType: null, wicket: null };
  if (r < 0.80 + batBoost * 0.5) return { runsBat: 2, extraRuns: 0, extraType: null, wicket: null };
  if (r < 0.93) return { runsBat: 4, extraRuns: 0, extraType: null, wicket: null };
  return { runsBat: 6, extraRuns: 0, extraType: null, wicket: null };
}
