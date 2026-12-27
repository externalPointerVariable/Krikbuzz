import { desc, eq } from "drizzle-orm";
import { balls, matches } from "@/db/schema";
import { ASK_REFUSAL, type AskIntent } from "@/lib/ask-intents";
import { getDb } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import { queryBatterStats, queryBowlerFigures, queryLastOver } from "./ask-sql";

export async function getMatchSeq(matchId: string): Promise<number> {
  if (!getServerEnv().DATABASE_URL) return 0;
  const [row] = await getDb()
    .select({ lastSeq: matches.lastSeq })
    .from(matches)
    .where(eq(matches.id, matchId))
    .limit(1);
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
  const ctx = { matchId, cycle: b.cycle, innings: b.innings, overNo: b.overNo, bowler: b.bowler };
  if (intent === "last_over") return queryLastOver(db, ctx);
  if (intent === "bowler_figures") return queryBowlerFigures(db, ctx, entity);
  if (intent === "top_scorer") return queryBatterStats(db, ctx);
  return entity ? queryBatterStats(db, ctx, entity) : ASK_REFUSAL;
}
