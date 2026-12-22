import { query } from "@/lib/db";

export async function fetchReplayBalls(matchId: string, since: number) {
  if (!process.env.DATABASE_URL) return [];
  const res = await query<Record<string, unknown>>(
    `SELECT * FROM balls
     WHERE match_id = $1 AND seq > $2
     ORDER BY seq ASC`,
    [matchId, since],
  );
  return res.rows;
}

export async function fetchLatestSeq(matchId: string): Promise<number> {
  if (!process.env.DATABASE_URL) return 0;
  const res = await query<{ last_seq: number }>(
    "SELECT last_seq FROM matches WHERE id = $1 LIMIT 1",
    [matchId],
  );
  return res.rows[0]?.last_seq ?? 0;
}
