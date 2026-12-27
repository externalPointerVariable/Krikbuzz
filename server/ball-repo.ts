import { and, desc, eq, gt, sql } from "drizzle-orm";
import { balls, matches } from "@/db/schema";
import { getDb } from "@/lib/db";
import { getMatchConditions } from "@/lib/cricket/conditions";
import { MATCH_SCRIPTS } from "@/lib/cricket/rosters";
import { getSeededCommentary, type BallFact } from "@/lib/commentary";
import { resolveNextDelivery } from "@/lib/cricket/cursor";
import { enrichBallCommentary } from "./ai-worker";
import { publishMatchEvent } from "./bus";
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
    const useLiveAi = process.env.LIVE_AI_COMMENTARY === "true";
    const seeded = useLiveAi ? null : getSeededCommentary(next.nextScriptId, b.innings, b.deliveryIndex);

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
        wicketType: b.wicketType, playerOut: b.playerOut, score: b.score, commentary: seeded,
      })
      .returning();

    if (b.score.legalBalls % 6 === 0 || b.inningsOver) {
      await scoreOverPredictions(tx, matchId, next.nextCycle, b.innings, b.overNo);
    }
    if (next.nextCycle > 4) {
      await tx.delete(balls).where(and(eq(balls.matchId, matchId), gt(sql`${next.nextCycle - 4}`, balls.cycle)));
    }
    return { seq: u.lastSeq, row, seeded, inningsOver: b.inningsOver, cycle: next.nextCycle, innings: b.innings };
  });

  if (published) {
    const ball = { ...published.row, over_no: published.row.overNo, ball_no: published.row.ballNo, non_striker: published.row.nonStriker, runs_bat: published.row.runsBat, extra_runs: published.row.extraRuns, extra_type: published.row.extraType, wicket_type: published.row.wicketType };
    publishMatchEvent({ type: "ball", matchId, seq: published.seq, payload: ball });
    if (!published.seeded) void enrichBallCommentary(matchId, published.seq, ball as unknown as BallFact).catch(() => {});
    if (published.inningsOver) void generateInningsSummary(matchId, published.cycle, published.innings).catch(() => {});
  }
  return published?.row ?? null;
}

export async function controlSimulation(matchId: string, action: "start" | "pause" | "step" | "reset") {
  if (action === "step") return stepMatch(matchId);
  const db = getDb();
  if (action === "start" || action === "pause") {
    const [row] = await db.update(matches).set({ simRunning: action === "start" }).where(eq(matches.id, matchId)).returning();
    return row ?? null;
  }
  const [row] = await db
    .update(matches)
    .set({ cycle: sql`${matches.cycle} + 1`, innings: 1, currentOver: 1, deliveryIndex: 0, scriptId: sql`(${matches.scriptId} % 3) + 1` })
    .where(eq(matches.id, matchId))
    .returning();
  return row ?? null;
}

export { getMatchConditions, MATCH_SCRIPTS, desc };
