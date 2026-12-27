import { and, eq, gt, sql } from "drizzle-orm";
import { balls, matches } from "@/db/schema";
import { getDb } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import { getSeededCommentary, templateCommentary, type BallFact } from "@/lib/commentary";
import { resolveNextDelivery } from "@/lib/cricket/cursor";
import { enrichBallCommentary } from "./ai-worker";
import { isWatched, publishMatchEvent } from "./bus";
import { scoreOverPredictions } from "./prediction-repo";
import { generateInningsSummary } from "./summary-repo";

export async function stepMatch(matchId: string) {
  const db = getDb();
  const published = await db.transaction(async (tx) => {
    const [m] = await tx.select().from(matches).where(eq(matches.id, matchId)).for("update");
    if (!m) return null;

    const next = resolveNextDelivery({
      cycle: m.cycle,
      innings: m.innings,
      script_id: m.scriptId,
      delivery_index: m.deliveryIndex,
    });
    const b = next.ball;
    // Outcomes vary by cycle, and the seeded lines were generated for cycle 1 only.
    const useSeeded = next.nextCycle === 1 && getServerEnv().LIVE_AI_COMMENTARY !== "true";
    const seeded = useSeeded ? getSeededCommentary(next.nextScriptId, b.innings, b.deliveryIndex) : null;
    const ballFact: BallFact = {
      over_no: b.overNo,
      ball_no: b.ballNo,
      striker: b.striker,
      bowler: b.bowler,
      runs_bat: b.runsBat,
      extra_runs: b.extraRuns,
      extra_type: b.extraType,
      wicket_type: b.wicketType,
      score: b.score,
    };

    const [u] = await tx
      .update(matches)
      .set({
        lastSeq: sql`${matches.lastSeq} + 1`,
        cycle: next.nextCycle,
        innings: next.nextInnings,
        currentOver: b.overNo,
        scriptId: next.nextScriptId,
        deliveryIndex: next.nextDeliveryIndex,
        title: next.title,
      })
      .where(eq(matches.id, matchId))
      .returning({ lastSeq: matches.lastSeq });

    const [row] = await tx
      .insert(balls)
      .values({
        matchId, seq: u.lastSeq, cycle: next.nextCycle, innings: b.innings,
        overNo: b.overNo, ballNo: b.ballNo, deliveryIndex: b.deliveryIndex,
        striker: b.striker, nonStriker: b.nonStriker, bowler: b.bowler,
        runsBat: b.runsBat, extraRuns: b.extraRuns, extraType: b.extraType,
        wicketType: b.wicketType, playerOut: b.playerOut, score: b.score, commentary: seeded ?? templateCommentary(ballFact),
      })
      .returning();

    if (b.overEnded || b.inningsOver) {
      await scoreOverPredictions(tx, matchId, next.nextCycle, b.innings, b.overNo);
    }
    if (next.nextCycle > 4) {
      await tx.delete(balls).where(and(eq(balls.matchId, matchId), gt(sql`${next.nextCycle - 4}`, balls.cycle)));
    }
    return { seq: u.lastSeq, row, seeded, ballFact, inningsOver: b.inningsOver, cycle: next.nextCycle, innings: b.innings };
  });

  if (!published) return null;
  const { row, ballFact } = published;
  const payload = { ...row, ...ballFact, non_striker: row.nonStriker };
  publishMatchEvent({ type: "ball", matchId, seq: published.seq, payload });
  const wantsAiLine = !published.seeded && getServerEnv().LIVE_AI_COMMENTARY !== "false" && isWatched(matchId);
  if (wantsAiLine) void enrichBallCommentary(matchId, published.seq, ballFact).catch(() => {});
  if (published.inningsOver) void generateInningsSummary(matchId, published.cycle, published.innings).catch(() => {});
  return row;
}
