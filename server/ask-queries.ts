import { query } from "@/lib/db";
import { ASK_REFUSAL, type AskIntent } from "@/lib/ask-intents";

export async function getMatchSeq(matchId: string): Promise<number> {
  if (!process.env.DATABASE_URL) return 0;
  const res = await query<{ last_seq: number }>(
    "SELECT last_seq FROM matches WHERE id = $1 LIMIT 1",
    [matchId],
  );
  return res.rows[0]?.last_seq ?? 0;
}

export async function runAskIntent(
  matchId: string,
  intent: AskIntent,
  entity?: string,
): Promise<string> {
  if (intent === "unknown") return ASK_REFUSAL;

  const latest = await query<{
    cycle: number;
    innings: number;
    over_no: number;
    bowler: string;
    striker: string;
    score: { runs: number; wickets: number; legalBalls: number; runRate: number; target: number | null };
  }>(
    `SELECT cycle, innings, over_no, bowler, striker, score
     FROM balls WHERE match_id = $1 ORDER BY seq DESC LIMIT 1`,
    [matchId],
  );
  const b = latest.rows[0];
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
    const ov = await query<{ total: string }>(
      `SELECT COALESCE(SUM(runs_bat + extra_runs), 0) AS total FROM balls
       WHERE match_id = $1 AND cycle = $2 AND innings = $3 AND over_no = $4`,
      [matchId, b.cycle, b.innings, Math.max(1, b.over_no)],
    );
    return `Over ${Math.max(1, b.over_no)} has yielded ${ov.rows[0]?.total ?? 0} runs.`;
  }
  if (intent === "bowler_figures") {
    const targetBowler = entity || b.bowler;
    const bw = await query<{ runs: string; wkts: string; legal: string; maidens: string }>(
      `WITH ov AS (
         SELECT over_no,
                COUNT(*) FILTER (WHERE extra_type IS NULL OR extra_type NOT IN ('wide','noball')) AS legal,
                COALESCE(SUM(CASE WHEN extra_type IN ('bye','legbye') THEN 0 ELSE runs_bat + extra_runs END),0) AS runs,
                COUNT(*) FILTER (WHERE wicket_type IS NOT NULL AND wicket_type != 'runout') AS wkts
         FROM balls WHERE match_id = $1 AND cycle = $2 AND innings = $3 AND bowler ILIKE $4
         GROUP BY over_no
       )
       SELECT COALESCE(SUM(runs),0) AS runs, COALESCE(SUM(wkts),0) AS wkts,
              COALESCE(SUM(legal),0) AS legal, COUNT(*) FILTER (WHERE legal = 6 AND runs = 0) AS maidens FROM ov`,
      [matchId, b.cycle, b.innings, `%${targetBowler}%`],
    );
    const r = bw.rows[0];
    const legal = Number(r?.legal ?? 0);
    return `${targetBowler}: ${Math.floor(legal / 6)}.${legal % 6}-${r?.maidens ?? 0}-${r?.runs ?? 0}-${r?.wkts ?? 0}.`;
  }
  const batRes = await query<{ striker: string; runs: string; balls: string }>(
    `SELECT striker, SUM(runs_bat) AS runs, COUNT(*) FILTER (WHERE extra_type IS DISTINCT FROM 'wide') AS balls
     FROM balls WHERE match_id = $1 AND cycle = $2 AND innings = $3
     ${intent === "batter" && entity ? "AND striker ILIKE $4" : ""}
     GROUP BY striker ORDER BY runs DESC LIMIT 1`,
    intent === "batter" && entity ? [matchId, b.cycle, b.innings, `%${entity}%`] : [matchId, b.cycle, b.innings],
  );
  const top = batRes.rows[0];
  if (!top) return ASK_REFUSAL;
  return `${top.striker} has ${top.runs} runs off ${top.balls} balls.`;
}
