import { generateInningsScript, type ScriptedBall } from "./scripts";
import { MATCH_SCRIPTS } from "./rosters";

export interface MatchCursor {
  cycle: number;
  innings: number;
  script_id: number;
  delivery_index: number;
}

export function resolveNextDelivery(cursor: MatchCursor): {
  ball: ScriptedBall;
  nextCycle: number;
  nextInnings: number;
  nextScriptId: number;
  nextDeliveryIndex: number;
  title: string;
} {
  let { cycle, innings, script_id: scriptId, delivery_index: idx } = cursor;

  const inn1 = generateInningsScript(scriptId, 1, null);
  const target = inn1[inn1.length - 1].score.runs + 1;

  if (innings === 1 && idx < inn1.length) {
    const ball = inn1[idx];
    return {
      ball,
      nextCycle: cycle,
      nextInnings: 1,
      nextScriptId: scriptId,
      nextDeliveryIndex: idx + 1,
      title: (MATCH_SCRIPTS[scriptId] ?? MATCH_SCRIPTS[1]).title,
    };
  }

  if (innings === 1) {
    innings = 2;
    idx = 0;
  }

  const inn2 = generateInningsScript(scriptId, 2, target);
  if (idx < inn2.length) {
    const ball = inn2[idx];
    return {
      ball,
      nextCycle: cycle,
      nextInnings: 2,
      nextScriptId: scriptId,
      nextDeliveryIndex: idx + 1,
      title: (MATCH_SCRIPTS[scriptId] ?? MATCH_SCRIPTS[1]).title,
    };
  }

  const nextCycle = cycle + 1;
  const nextScriptId = (scriptId % 3) + 1;
  const freshInn1 = generateInningsScript(nextScriptId, 1, null);
  return {
    ball: freshInn1[0],
    nextCycle,
    nextInnings: 1,
    nextScriptId,
    nextDeliveryIndex: 1,
    title: (MATCH_SCRIPTS[nextScriptId] ?? MATCH_SCRIPTS[1]).title,
  };
}

