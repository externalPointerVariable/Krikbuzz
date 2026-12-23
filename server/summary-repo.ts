import { query } from "@/lib/db";
import { callLlm } from "@/lib/llm";
import { publishMatchEvent } from "./bus";

export async function generateInningsSummary(
  matchId: string,
  cycle: number,
  innings: number,
) {
  const existing = await query(
    "SELECT summary, highlights FROM innings_summaries WHERE match_id = $1 AND cycle = $2 AND innings = $3",
    [matchId, cycle, innings],
  );
  if (existing.rows[0]) return existing.rows[0];

  const tot = await query<{ runs: string; wkts: string }>(
    `SELECT COALESCE(SUM(runs_bat + extra_runs),0) AS runs,
            COUNT(*) FILTER (WHERE wicket_type IS NOT NULL) AS wkts
     FROM balls WHERE match_id = $1 AND cycle = $2 AND innings = $3`,
    [matchId, cycle, innings],
  );
  const bat = await query<{ striker: string; runs: string }>(
    `SELECT striker, SUM(runs_bat) AS runs FROM balls
     WHERE match_id = $1 AND cycle = $2 AND innings = $3
     GROUP BY striker ORDER BY runs DESC LIMIT 1`,
    [matchId, cycle, innings],
  );
  const bowl = await query<{ bowler: string; wkts: string }>(
    `SELECT bowler, COUNT(*) FILTER (WHERE wicket_type IS NOT NULL AND wicket_type != 'runout') AS wkts
     FROM balls WHERE match_id = $1 AND cycle = $2 AND innings = $3
     GROUP BY bowler ORDER BY wkts DESC LIMIT 1`,
    [matchId, cycle, innings],
  );

  const highlights = [
    `Innings ${innings} total: ${tot.rows[0]?.runs ?? 0}/${tot.rows[0]?.wkts ?? 0}`,
    bat.rows[0] ? `Top batter: ${bat.rows[0].striker} (${bat.rows[0].runs} runs)` : "No batting stats",
    bowl.rows[0] ? `Top bowler: ${bowl.rows[0].bowler} (${bowl.rows[0].wkts} wkts)` : "No bowling stats",
  ];
  const fallback = `Innings ${innings} wrap: ${highlights.join(" | ")}.`;
  const ai = await callLlm(
    `Highlights: ${highlights.join("; ")}`,
    "Summarize these 3 cricket innings highlights in 1 crisp sentence without inventing numbers.",
    1500,
  );
  const summary = ai || fallback;

  await query(
    `INSERT INTO innings_summaries (match_id, cycle, innings, summary, highlights)
     VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING`,
    [matchId, cycle, innings, summary, JSON.stringify(highlights)],
  );
  const payload = { cycle, innings, summary, highlights };
  publishMatchEvent({ type: "summary", matchId, payload });
  return payload;
}

export async function getLatestSummary(matchId: string) {
  const res = await query(
    `SELECT cycle, innings, summary, highlights FROM innings_summaries
     WHERE match_id = $1 ORDER BY cycle DESC, innings DESC LIMIT 1`,
    [matchId],
  );
  return res.rows[0] ?? null;
}
