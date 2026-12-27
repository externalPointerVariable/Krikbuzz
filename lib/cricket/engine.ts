import type { DeliveryInput, InningsState } from "./types";

const MAX_LEGAL_BALLS = 120;

export function createInitialInningsState(
  battingOrder: string[],
  target: number | null,
): InningsState {
  return {
    score: { runs: 0, wickets: 0, legalBalls: 0, runRate: 0, target },
    striker: battingOrder[0],
    nonStriker: battingOrder[1],
    battingOrder,
    nextBatterIdx: 2,
    inningsOver: false,
    overEnded: false,
  };
}

export function isLegalDelivery(extraType: DeliveryInput["extraType"]): boolean {
  return extraType !== "wide" && extraType !== "noball";
}

export function applyDelivery(
  state: InningsState,
  delivery: DeliveryInput,
): InningsState {
  const legal = isLegalDelivery(delivery.extraType);
  const runs = state.score.runs + delivery.runsBat + delivery.extraRuns;
  const legalBalls = state.score.legalBalls + (legal ? 1 : 0);
  const wickets = state.score.wickets + (delivery.wicketType ? 1 : 0);
  const runRate = legalBalls === 0 ? 0 : Number(((runs * 6) / legalBalls).toFixed(2));

  let striker = state.striker;
  let nonStriker = state.nonStriker;
  let nextBatterIdx = state.nextBatterIdx;

  if (delivery.wicketType && wickets < 10 && nextBatterIdx < state.battingOrder.length) {
    const incoming = state.battingOrder[nextBatterIdx++];
    if (delivery.playerOut === nonStriker) nonStriker = incoming;
    else striker = incoming;
  }

  const runningRuns =
    delivery.extraType === "wide"
      ? Math.max(0, delivery.extraRuns - 1)
      : delivery.extraType === "noball"
        ? delivery.runsBat
        : delivery.runsBat + delivery.extraRuns;
  if (runningRuns % 2 === 1) [striker, nonStriker] = [nonStriker, striker];

  const overEnded = legal && legalBalls > 0 && legalBalls % 6 === 0;
  if (overEnded) [striker, nonStriker] = [nonStriker, striker];

  const chaseWon = state.score.target !== null && runs >= state.score.target;
  const inningsOver = wickets >= 10 || legalBalls >= MAX_LEGAL_BALLS || chaseWon;

  return {
    score: { runs, wickets, legalBalls, runRate, target: state.score.target },
    striker,
    nonStriker,
    battingOrder: state.battingOrder,
    nextBatterIdx,
    inningsOver,
    overEnded,
  };
}

