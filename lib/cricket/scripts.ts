import { applyDelivery, createInitialInningsState, isLegalDelivery } from "./engine";
import { MATCH_SCRIPTS } from "./rosters";
import type { DeliveryInput, ExtraType, ScoreSnapshot } from "./types";

export interface ScriptedBall extends DeliveryInput {
  innings: number;
  overNo: number;
  ballNo: number;
  deliveryIndex: number;
  score: ScoreSnapshot;
  inningsOver: boolean;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickOutcome(rand: () => number) {
  const r = rand();
  if (r < 0.04) return { runsBat: 0, extraRuns: 1, extraType: "wide" as ExtraType, wicket: null };
  if (r < 0.06) return { runsBat: 1, extraRuns: 1, extraType: "noball" as ExtraType, wicket: null };
  if (r < 0.08) return { runsBat: 0, extraRuns: 1, extraType: "bye" as ExtraType, wicket: null };
  if (r < 0.13) return { runsBat: 0, extraRuns: 0, extraType: null, wicket: "caught" };
  if (r < 0.42) return { runsBat: 0, extraRuns: 0, extraType: null, wicket: null };
  if (r < 0.72) return { runsBat: 1, extraRuns: 0, extraType: null, wicket: null };
  if (r < 0.82) return { runsBat: 2, extraRuns: 0, extraType: null, wicket: null };
  if (r < 0.94) return { runsBat: 4, extraRuns: 0, extraType: null, wicket: null };
  return { runsBat: 6, extraRuns: 0, extraType: null, wicket: null };
}

export function generateInningsScript(
  scriptId: number,
  innings: 1 | 2,
  target: number | null,
): ScriptedBall[] {
  const cfg = MATCH_SCRIPTS[scriptId] ?? MATCH_SCRIPTS[1];
  const batting = cfg.teams[innings - 1];
  const bowling = cfg.teams[innings === 1 ? 1 : 0];
  const rand = mulberry32(scriptId * 1009 + innings * 97);

  let state = createInitialInningsState(batting.batters, target);
  const balls: ScriptedBall[] = [];
  let idx = 0;

  while (!state.inningsOver && idx < 180) {
    const out = pickOutcome(rand);
    const overNo = Math.floor(state.score.legalBalls / 6) + 1;
    const bowler = bowling.bowlers[(overNo - 1) % bowling.bowlers.length];
    const delivery: DeliveryInput = {
      striker: state.striker,
      nonStriker: state.nonStriker,
      bowler,
      runsBat: out.runsBat,
      extraRuns: out.extraRuns,
      extraType: out.extraType,
      wicketType: out.wicket,
      playerOut: out.wicket ? state.striker : null,
    };
    const next = applyDelivery(state, delivery);
    const legalAfter = next.score.legalBalls;
    const ballNo = isLegalDelivery(out.extraType) ? ((legalAfter - 1) % 6) + 1 : 0;

    balls.push({
      ...delivery,
      innings,
      overNo,
      ballNo,
      deliveryIndex: idx++,
      score: next.score,
      inningsOver: next.inningsOver,
    });
    state = next;
  }
  return balls;
}

