import { and, desc, eq, sql } from "drizzle-orm";
import { balls, inningsSummaries } from "@/db/schema";
import { getDb } from "@/lib/db";
import { callLlm } from "@/lib/llm";
import { publishMatchEvent } from "./bus";

export async function generateInningsSummary(matchId: string, cycle: number, innings: number) {
  const db = getDb();
  const [existing] = await db
    .select({ summary: inningsSummaries.summary, highlights: inningsSummaries.highlights })
    .from(inningsSummaries)
    .where(and(eq(inningsSummaries.matchId, matchId), eq(inningsSummaries.cycle, cycle), eq(inningsSummaries.innings, innings)));
  if (existing) return existing;

  const [tot] = await db
    .select({
      runs: sql<number>`COALESCE(SUM(${balls.runsBat} + ${balls.extraRuns}), 0)::int`,
      wkts: sql<number>`COUNT(*) FILTER (WHERE ${balls.wicketType} IS NOT NULL)::int`,
    })
    .from(balls)
    .where(and(eq(balls.matchId, matchId), eq(balls.cycle, cycle), eq(balls.innings, innings)));

  const [bat] = await db
    .select({ striker: balls.striker, runs: sql<number>`SUM(${balls.runsBat})::int` })
    .from(balls)
    .where(and(eq(balls.matchId, matchId), eq(balls.cycle, cycle), eq(balls.innings, innings)))
    .groupBy(balls.striker)
    .orderBy(desc(sql`SUM(${balls.runsBat})`))
    .limit(1);

  const [bowl] = await db
    .select({
      bowler: balls.bowler,
      wkts: sql<number>`COUNT(*) FILTER (WHERE ${balls.wicketType} IS NOT NULL AND ${balls.wicketType} != 'runout')::int`,
    })
    .from(balls)
    .where(and(eq(balls.matchId, matchId), eq(balls.cycle, cycle), eq(balls.innings, innings)))
    .groupBy(balls.bowler)
    .orderBy(desc(sql`COUNT(*) FILTER (WHERE ${balls.wicketType} IS NOT NULL AND ${balls.wicketType} != 'runout')`))
    .limit(1);

  const highlights = [
    `Innings ${innings} total: ${tot?.runs ?? 0}/${tot?.wkts ?? 0}`,
    bat ? `Top batter: ${bat.striker} (${bat.runs} runs)` : "No batting stats",
    bowl ? `Top bowler: ${bowl.bowler} (${bowl.wkts} wkts)` : "No bowling stats",
  ];
  const fallback = `Innings ${innings} wrap: ${highlights.join(" | ")}.`;
  const ai = await callLlm(
    `Highlights: ${highlights.join("; ")}`,
    "Summarize these 3 cricket innings highlights in 1 crisp sentence without inventing numbers.",
    1500,
  );
  const summary = ai || fallback;

  await db
    .insert(inningsSummaries)
    .values({ matchId, cycle, innings, summary, highlights })
    .onConflictDoNothing();
  const payload = { cycle, innings, summary, highlights };
  publishMatchEvent({ type: "summary", matchId, payload });
  return payload;
}

export async function getLatestSummary(matchId: string) {
  const [row] = await getDb()
    .select({
      cycle: inningsSummaries.cycle,
      innings: inningsSummaries.innings,
      summary: inningsSummaries.summary,
      highlights: inningsSummaries.highlights,
    })
    .from(inningsSummaries)
    .where(eq(inningsSummaries.matchId, matchId))
    .orderBy(desc(inningsSummaries.cycle), desc(inningsSummaries.innings))
    .limit(1);
  return row ?? null;
}
