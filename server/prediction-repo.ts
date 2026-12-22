import type { PoolClient } from "pg";
import { getPool, query } from "@/lib/db";
import { scorePrediction, type Bucket } from "@/lib/scoring";

export async function placePrediction(input: {
  matchId: string;
  userId: string;
  innings: number;
  over: number;
  bucket: Bucket;
}): Promise<{ status: 201 | 404 | 409; error?: string }> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const mRes = await client.query(
      "SELECT cycle, innings FROM matches WHERE id = $1 FOR SHARE",
      [input.matchId],
    );
    const match = mRes.rows[0];
    if (!match) {
      await client.query("ROLLBACK");
      return { status: 404, error: "Match not found" };
    }
    if (input.innings < match.innings) {
      await client.query("ROLLBACK");
      return { status: 409, error: "Innings already completed" };
    }
    const started = await client.query(
      `SELECT 1 FROM balls
       WHERE match_id = $1 AND cycle = $2 AND innings = $3 AND over_no = $4
       LIMIT 1`,
      [input.matchId, match.cycle, input.innings, input.over],
    );
    if ((started.rowCount ?? 0) > 0) {
      await client.query("ROLLBACK");
      return { status: 409, error: "Over already started" };
    }
    await client.query(
      `INSERT INTO predictions (match_id, cycle, innings, over_no, user_id, bucket)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [input.matchId, match.cycle, input.innings, input.over, input.userId, input.bucket],
    );
    await client.query("COMMIT");
    return { status: 201 };
  } catch (err: unknown) {
    await client.query("ROLLBACK").catch(() => {});
    if ((err as { code?: string })?.code === "23505") {
      return { status: 409, error: "Duplicate prediction for this over" };
    }
    throw err;
  } finally {
    client.release();
  }
}

export async function scoreOverPredictions(
  client: PoolClient,
  matchId: string,
  cycle: number,
  innings: number,
  overNo: number,
): Promise<void> {
  const sumRes = await client.query<{ total: string }>(
    `SELECT COALESCE(SUM(runs_bat + extra_runs), 0) AS total
     FROM balls
     WHERE match_id = $1 AND cycle = $2 AND innings = $3 AND over_no = $4`,
    [matchId, cycle, innings, overNo],
  );
  const overRuns = Number.parseInt(sumRes.rows[0]?.total ?? "0", 10);
  const picks = await client.query<{ user_id: string; bucket: Bucket }>(
    `SELECT user_id, bucket FROM predictions
     WHERE match_id = $1 AND cycle = $2 AND innings = $3 AND over_no = $4 AND points IS NULL`,
    [matchId, cycle, innings, overNo],
  );
  for (const row of picks.rows) {
    const pts = scorePrediction(row.bucket, overRuns);
    await client.query(
      `UPDATE predictions SET points = $5
       WHERE match_id = $1 AND cycle = $2 AND innings = $3 AND over_no = $4 AND user_id = $6`,
      [matchId, cycle, innings, overNo, pts, row.user_id],
    );
  }
}

export async function getLeaderboard(matchId: string) {
  const res = await query(
    `SELECT u.id AS user_id, u.name,
            COALESCE(SUM(p.points), 0)::int AS total_points,
            COUNT(*) FILTER (WHERE p.points = 10)::int AS exact_picks,
            MIN(p.created_at) AS earliest_at
     FROM predictions p
     JOIN users u ON u.id = p.user_id
     WHERE p.match_id = $1 AND p.points IS NOT NULL
     GROUP BY u.id, u.name
     ORDER BY total_points DESC, exact_picks DESC, earliest_at ASC
     LIMIT 50`,
    [matchId],
  );
  return res.rows;
}
