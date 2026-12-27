import { and, eq, isNull, sql } from "drizzle-orm";
import { balls, matches, predictions } from "@/db/schema";
import { getDb, type DbTx } from "@/lib/db";
import { pgErrorCode } from "@/lib/pg-error";
import { scorePrediction, type Bucket } from "@/lib/scoring";

export { getLeaderboard } from "./leaderboard-repo";

export async function placePrediction(input: {
  matchId: string;
  userId: string;
  innings: number;
  over: number;
  bucket: Bucket;
}): Promise<{ status: 201 | 404 | 409; error?: string }> {
  try {
    return await getDb().transaction(async (tx) => {
      const [match] = await tx
        .select({ cycle: matches.cycle, innings: matches.innings })
        .from(matches)
        .where(eq(matches.id, input.matchId))
        .for("share");
      if (!match) return { status: 404, error: "Match not found" };
      if (input.innings < match.innings) return { status: 409, error: "Innings already completed" };

      const started = await tx
        .select({ seq: balls.seq })
        .from(balls)
        .where(
          and(
            eq(balls.matchId, input.matchId),
            eq(balls.cycle, match.cycle),
            eq(balls.innings, input.innings),
            eq(balls.overNo, input.over),
          ),
        )
        .limit(1);
      if (started.length > 0) return { status: 409, error: "Over already started" };

      await tx.insert(predictions).values({
        matchId: input.matchId,
        cycle: match.cycle,
        innings: input.innings,
        overNo: input.over,
        userId: input.userId,
        bucket: input.bucket,
      });
      return { status: 201 };
    });
  } catch (err: unknown) {
    if (pgErrorCode(err) === "23505") {
      return { status: 409, error: "Duplicate prediction for this over" };
    }
    throw err;
  }
}

export async function scoreOverPredictions(
  tx: DbTx,
  matchId: string,
  cycle: number,
  innings: number,
  overNo: number,
): Promise<void> {
  const scope = and(
    eq(predictions.matchId, matchId),
    eq(predictions.cycle, cycle),
    eq(predictions.innings, innings),
    eq(predictions.overNo, overNo),
  );
  const [sum] = await tx
    .select({ total: sql<number>`COALESCE(SUM(${balls.runsBat} + ${balls.extraRuns}), 0)::int` })
    .from(balls)
    .where(and(eq(balls.matchId, matchId), eq(balls.cycle, cycle), eq(balls.innings, innings), eq(balls.overNo, overNo)));

  const overRuns = sum?.total ?? 0;
  const picks = await tx
    .select({ userId: predictions.userId, bucket: predictions.bucket })
    .from(predictions)
    .where(and(scope, isNull(predictions.points)));

  for (const row of picks) {
    const pts = scorePrediction(row.bucket as Bucket, overRuns);
    await tx.update(predictions).set({ points: pts }).where(and(scope, eq(predictions.userId, row.userId)));
  }
}
