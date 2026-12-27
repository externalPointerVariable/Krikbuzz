import { getMatchConditions } from "./conditions";
import { applyDelivery, createInitialInningsState, isLegalDelivery } from "./engine";
import { seededRand } from "./rand";
import { MATCH_SCRIPTS } from "./rosters";
import { pickBowler, pickOutcome } from "./script-helpers";
import type { DeliveryInput, ScoreSnapshot } from "./types";

export interface ScriptedBall extends DeliveryInput {
  innings: number;
  overNo: number;
  ballNo: number;
  deliveryIndex: number;
  score: ScoreSnapshot;
  overEnded: boolean;
  inningsOver: boolean;
}

export function generateInningsScript(
  scriptId: number,
  innings: 1 | 2,
  target: number | null,
  cycle = 1,
): ScriptedBall[] {
  const cfg = MATCH_SCRIPTS[scriptId] ?? MATCH_SCRIPTS[1];
  const cond = getMatchConditions(scriptId, cycle);
  const batting = cfg.teams[innings - 1];
  const bowling = cfg.teams[innings === 1 ? 1 : 0];
  const rand = seededRand(scriptId * 1009 + innings * 97 + cycle * 13);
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
      deliveryIndex: idx++, score: next.score, overEnded: next.overEnded, inningsOver: next.inningsOver,
    });
    state = next;
  }
  return balls;
}
