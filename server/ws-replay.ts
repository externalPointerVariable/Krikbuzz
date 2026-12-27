import { and, asc, eq, gt } from "drizzle-orm";
import { balls, matches } from "@/db/schema";
import { getDb } from "@/lib/db";
import { getServerEnv } from "@/lib/env";

export async function fetchReplayBalls(matchId: string, since: number) {
  if (!getServerEnv().DATABASE_URL) return [];
  const rows = await getDb()
    .select()
    .from(balls)
    .where(and(eq(balls.matchId, matchId), gt(balls.seq, since)))
    .orderBy(asc(balls.seq));

  return rows.map((r) => ({
    ...r,
    over_no: r.overNo,
    ball_no: r.ballNo,
    non_striker: r.nonStriker,
    runs_bat: r.runsBat,
    extra_runs: r.extraRuns,
    extra_type: r.extraType,
    wicket_type: r.wicketType,
  }));
}

export async function fetchLatestSeq(matchId: string): Promise<number> {
  if (!getServerEnv().DATABASE_URL) return 0;
  const [row] = await getDb()
    .select({ lastSeq: matches.lastSeq })
    .from(matches)
    .where(eq(matches.id, matchId))
    .limit(1);
  return row?.lastSeq ?? 0;
}
