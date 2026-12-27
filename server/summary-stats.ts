import { and, desc, eq, sql } from "drizzle-orm";
import { balls } from "@/db/schema";
import type { DbClient } from "@/lib/db";

export async function buildSummaryHighlights(
  db: DbClient,
  matchId: string,
  cycle: number,
  innings: number,
) {
  const scope = and(eq(balls.matchId, matchId), eq(balls.cycle, cycle), eq(balls.innings, innings));
  const [tot] = await db
    .select({
      runs: sql<number>`COALESCE(SUM(${balls.runsBat} + ${balls.extraRuns}), 0)::int`,
      wkts: sql<number>`COUNT(*) FILTER (WHERE ${balls.wicketType} IS NOT NULL)::int`,
    })
    .from(balls)
    .where(scope);

  const [bat] = await db
    .select({ striker: balls.striker, runs: sql<number>`SUM(${balls.runsBat})::int` })
    .from(balls)
    .where(scope)
    .groupBy(balls.striker)
    .orderBy(desc(sql`SUM(${balls.runsBat})`))
    .limit(1);

  const wktSql = sql<number>`COUNT(*) FILTER (WHERE ${balls.wicketType} IS NOT NULL AND ${balls.wicketType} != 'runout')::int`;
  const [bowl] = await db
    .select({ bowler: balls.bowler, wkts: wktSql })
    .from(balls)
    .where(scope)
    .groupBy(balls.bowler)
    .orderBy(desc(wktSql))
    .limit(1);

  const runs = tot?.runs ?? 0;
  const wkts = tot?.wkts ?? 0;
  const highlights = [
    `Innings ${innings} total: ${runs}/${wkts}`,
    bat ? `Top batter: ${bat.striker} (${bat.runs} runs)` : "No batting stats",
    bowl ? `Top bowler: ${bowl.bowler} (${bowl.wkts} wkts)` : "No bowling stats",
  ];
  const allowedNumbers = new Set<string>([
    String(innings),
    String(runs),
    String(wkts),
    ...(bat ? [String(bat.runs)] : []),
    ...(bowl ? [String(bowl.wkts)] : []),
  ]);
  return { highlights, allowedNumbers };
}
