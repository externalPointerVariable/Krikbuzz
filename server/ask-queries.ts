import { and, desc, eq, ilike, sql } from "drizzle-orm";
import { balls, matches } from "@/db/schema";
import { ASK_REFUSAL, type AskIntent } from "@/lib/ask-intents";
import { getDb } from "@/lib/db";

export async function getMatchSeq(matchId: string): Promise<number> {
  if (!process.env.DATABASE_URL) return 0;
  const [row] = await getDb().select({ lastSeq: matches.lastSeq }).from(matches).where(eq(matches.id, matchId)).limit(1);
  return row?.lastSeq ?? 0;
}

export async function runAskIntent(matchId: string, intent: AskIntent, entity?: string): Promise<string> {
  if (intent === "unknown") return ASK_REFUSAL;
  const db = getDb();
  const [b] = await db
    .select({ cycle: balls.cycle, innings: balls.innings, overNo: balls.overNo, bowler: balls.bowler, score: balls.score })
    .from(balls)
    .where(eq(balls.matchId, matchId))
    .orderBy(desc(balls.seq))
    .limit(1);
  if (!b) return "No deliveries bowled yet in this match.";

  const overs = `${Math.floor(b.score.legalBalls / 6)}.${b.score.legalBalls % 6}`;
  if (intent === "score") return `Score is ${b.score.runs}/${b.score.wickets} in ${overs} overs (Innings ${b.innings}).`;
  if (intent === "run_rate") return `Current run rate is ${b.score.runRate}.`;
  if (intent === "wickets") return `${b.score.wickets} wicket${b.score.wickets === 1 ? "" : "s"} have fallen.`;
  if (intent === "target") {
    return b.score.target !== null
      ? `Target is ${b.score.target} (need ${Math.max(0, b.score.target - b.score.runs)} more runs).`
      : "No target set yet (Innings 1 in progress).";
  }
  if (intent === "last_over") {
    const ovNo = Math.max(1, b.overNo);
    const [ov] = await db
      .select({ total: sql<number>`COALESCE(SUM(${balls.runsBat} + ${balls.extraRuns}), 0)::int` })
      .from(balls)
      .where(and(eq(balls.matchId, matchId), eq(balls.cycle, b.cycle), eq(balls.innings, b.innings), eq(balls.overNo, ovNo)));
    return `Over ${ovNo} has yielded ${ov?.total ?? 0} runs.`;
  }
  if (intent === "bowler_figures") {
    const targetBowler = entity || b.bowler;
    const rows = await db
      .select({
        legal: sql<number>`COUNT(*) FILTER (WHERE ${balls.extraType} IS NULL OR ${balls.extraType} NOT IN ('wide','noball'))::int`,
        runs: sql<number>`COALESCE(SUM(CASE WHEN ${balls.extraType} IN ('bye','legbye') THEN 0 ELSE ${balls.runsBat} + ${balls.extraRuns} END), 0)::int`,
        wkts: sql<number>`COUNT(*) FILTER (WHERE ${balls.wicketType} IS NOT NULL AND ${balls.wicketType} != 'runout')::int`,
      })
      .from(balls)
      .where(and(eq(balls.matchId, matchId), eq(balls.cycle, b.cycle), eq(balls.innings, b.innings), ilike(balls.bowler, `%${targetBowler}%`)))
      .groupBy(balls.overNo);
    const legal = rows.reduce((a, r) => a + r.legal, 0);
    const runs = rows.reduce((a, r) => a + r.runs, 0);
    const wkts = rows.reduce((a, r) => a + r.wkts, 0);
    const maidens = rows.filter((r) => r.legal === 6 && r.runs === 0).length;
    return `${targetBowler}: ${Math.floor(legal / 6)}.${legal % 6}-${maidens}-${runs}-${wkts}.`;
  }
  const where = and(
    eq(balls.matchId, matchId),
    eq(balls.cycle, b.cycle),
    eq(balls.innings, b.innings),
    ...(intent === "batter" && entity ? [ilike(balls.striker, `%${entity}%`)] : []),
  );
  const [top] = await db
    .select({
      striker: balls.striker,
      runs: sql<number>`SUM(${balls.runsBat})::int`,
      balls: sql<number>`COUNT(*) FILTER (WHERE ${balls.extraType} IS DISTINCT FROM 'wide')::int`,
    })
    .from(balls)
    .where(where)
    .groupBy(balls.striker)
    .orderBy(desc(sql`SUM(${balls.runsBat})`))
    .limit(1);
  return top ? `${top.striker} has ${top.runs} runs off ${top.balls} balls.` : ASK_REFUSAL;
}
