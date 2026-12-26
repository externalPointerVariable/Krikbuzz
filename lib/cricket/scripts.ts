import rulesData from "../../data/cricket_rules.json";
import { getMatchConditions, type MatchConditions } from "./conditions";
import { applyDelivery, createInitialInningsState, isLegalDelivery } from "./engine";
import { MATCH_SCRIPTS, type TeamRoster } from "./rosters";
import type { DeliveryInput, ExtraType, ScoreSnapshot } from "./types";

export interface ScriptedBall extends DeliveryInput {
  innings: number;
  overNo: number;
  ballNo: number;
  deliveryIndex: number;
  score: ScoreSnapshot;
  inningsOver: boolean;
}

const MAX_BOWLER_OVERS = rulesData.other_key_rules.max_overs_per_bowler_t20;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickBowler(bowling: TeamRoster, overNo: number, oversUsed: Map<string, number>, prev: string) {
  const pool = overNo <= 6 || overNo >= 16 ? bowling.paceBowlers : bowling.spinBowlers;
  const underQuota = (list: string[]) => list.filter((b) => (oversUsed.get(b) ?? 0) < MAX_BOWLER_OVERS && b !== prev);
  const candidates = underQuota(pool);
  const list = candidates.length > 0 ? candidates : underQuota(bowling.bowlers);
  return (list.length > 0 ? list : bowling.bowlers)[(overNo - 1) % Math.max(1, list.length)];
}

function pickOutcome(rand: () => number, overNo: number, innings: number, freeHit: boolean, cond: MatchConditions) {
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

export function generateInningsScript(scriptId: number, innings: 1 | 2, target: number | null, cycle = 1): ScriptedBall[] {
  const cfg = MATCH_SCRIPTS[scriptId] ?? MATCH_SCRIPTS[1];
  const cond = getMatchConditions(scriptId, cycle);
  const batting = cfg.teams[innings - 1];
  const bowling = cfg.teams[innings === 1 ? 1 : 0];
  const rand = mulberry32(scriptId * 1009 + innings * 97 + cycle * 13);
  let state = createInitialInningsState(batting.batters, target);
  const balls: ScriptedBall[] = [];
  const oversUsed = new Map<string, number>();
  let idx = 0, lastOver = 0, bowler = bowling.paceBowlers[0], freeHit = false;

  while (!state.inningsOver && idx < 180) {
    const overNo = Math.floor(state.score.legalBalls / 6) + 1;
    if (overNo !== lastOver) {
      bowler = pickBowler(bowling, overNo, oversUsed, bowler);
      oversUsed.set(bowler, (oversUsed.get(bowler) ?? 0) + 1);
      lastOver = overNo;
    }
    const out = pickOutcome(rand, overNo, innings, freeHit, cond);
    const delivery: DeliveryInput = {
      striker: state.striker, nonStriker: state.nonStriker, bowler,
      runsBat: out.runsBat, extraRuns: out.extraRuns, extraType: out.extraType,
      wicketType: out.wicket, playerOut: out.wicket ? state.striker : null,
    };
    const next = applyDelivery(state, delivery);
    const legal = isLegalDelivery(out.extraType);
    if (out.extraType === "noball") freeHit = true;
    else if (legal) freeHit = false;
    balls.push({
      ...delivery, innings, overNo,
      ballNo: legal ? ((next.score.legalBalls - 1) % 6) + 1 : 0,
      deliveryIndex: idx++, score: next.score, inningsOver: next.inningsOver,
    });
    state = next;
  }
  return balls;
}
