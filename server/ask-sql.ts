import { and, desc, eq, ilike, sql } from "drizzle-orm";
import { balls } from "@/db/schema";
import { ASK_REFUSAL } from "@/lib/ask-intents";
import type { DbClient } from "@/lib/db";

interface BallContext {
  matchId: string;
  cycle: number;
  innings: number;
  overNo: number;
  bowler: string;
}

export async function queryLastOver(db: DbClient, ctx: BallContext): Promise<string> {
  const ovNo = Math.max(1, ctx.overNo);
  const [ov] = await db
    .select({ total: sql<number>`COALESCE(SUM(${balls.runsBat} + ${balls.extraRuns}), 0)::int` })
    .from(balls)
    .where(and(eq(balls.matchId, ctx.matchId), eq(balls.cycle, ctx.cycle), eq(balls.innings, ctx.innings), eq(balls.overNo, ovNo)));
  return `Over ${ovNo} has yielded ${ov?.total ?? 0} runs.`;
}

export async function queryBowlerFigures(db: DbClient, ctx: BallContext, entity?: string): Promise<string> {
  const target = entity || ctx.bowler;
  const rows = await db
    .select({
      legal: sql<number>`COUNT(*) FILTER (WHERE ${balls.extraType} IS NULL OR ${balls.extraType} NOT IN ('wide','noball'))::int`,
      runs: sql<number>`COALESCE(SUM(CASE WHEN ${balls.extraType} IN ('bye','legbye') THEN 0 ELSE ${balls.runsBat} + ${balls.extraRuns} END), 0)::int`,
      wkts: sql<number>`COUNT(*) FILTER (WHERE ${balls.wicketType} IS NOT NULL AND ${balls.wicketType} != 'runout')::int`,
    })
    .from(balls)
    .where(and(eq(balls.matchId, ctx.matchId), eq(balls.cycle, ctx.cycle), eq(balls.innings, ctx.innings), ilike(balls.bowler, `%${target}%`)))
    .groupBy(balls.overNo);
  if (rows.length === 0) return ASK_REFUSAL;
  const legal = rows.reduce((a, r) => a + r.legal, 0);
  const runs = rows.reduce((a, r) => a + r.runs, 0);
  const wkts = rows.reduce((a, r) => a + r.wkts, 0);
  const maidens = rows.filter((r) => r.legal === 6 && r.runs === 0).length;
  return `${target}: ${Math.floor(legal / 6)}.${legal % 6}-${maidens}-${runs}-${wkts}.`;
}

export async function queryBatterStats(db: DbClient, ctx: BallContext, entity?: string): Promise<string> {
  const where = and(
    eq(balls.matchId, ctx.matchId),
    eq(balls.cycle, ctx.cycle),
    eq(balls.innings, ctx.innings),
    ...(entity ? [ilike(balls.striker, `%${entity}%`)] : []),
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
