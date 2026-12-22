import { getPool } from "@/lib/db";
import { resolveNextDelivery } from "@/lib/cricket/cursor";
import { publishMatchEvent } from "./bus";
import { scoreOverPredictions } from "./prediction-repo";

export async function stepMatch(matchId: string) {
  const client = await getPool().connect();
  let published: { seq: number; row: Record<string, unknown> } | null = null;
  try {
    await client.query("BEGIN");
    const mRes = await client.query(
      "SELECT * FROM matches WHERE id = $1 FOR UPDATE",
      [matchId],
    );
    const match = mRes.rows[0];
    if (!match) {
      await client.query("ROLLBACK");
      return null;
    }
    const next = resolveNextDelivery(match);
    const b = next.ball;
    const uRes = await client.query(
      `UPDATE matches SET last_seq = last_seq + 1, cycle = $2, innings = $3,
       current_over = $4, script_id = $5, delivery_index = $6, title = $7
       WHERE id = $1 RETURNING last_seq`,
      [matchId, next.nextCycle, next.nextInnings, b.overNo, next.nextScriptId, next.nextDeliveryIndex, next.title],
    );
    const seq: number = uRes.rows[0].last_seq;
    const iRes = await client.query(
      `INSERT INTO balls (match_id, seq, cycle, innings, over_no, ball_no,
       delivery_index, striker, non_striker, bowler, runs_bat, extra_runs,
       extra_type, wicket_type, player_out, score)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING *`,
      [matchId, seq, next.nextCycle, b.innings, b.overNo, b.ballNo,
       b.deliveryIndex, b.striker, b.nonStriker, b.bowler, b.runsBat,
       b.extraRuns, b.extraType, b.wicketType, b.playerOut, JSON.stringify(b.score)],
    );
    if (b.score.legalBalls % 6 === 0 || b.inningsOver) {
      await scoreOverPredictions(client, matchId, next.nextCycle, b.innings, b.overNo);
    }
    if (next.nextCycle > 4) {
      await client.query("DELETE FROM balls WHERE match_id = $1 AND cycle <= $2", [
        matchId,
        next.nextCycle - 4,
      ]);
    }
    await client.query("COMMIT");
    published = { seq, row: iRes.rows[0] };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
  if (published) {
    publishMatchEvent({ type: "ball", matchId, seq: published.seq, payload: published.row });
  }
  return published?.row ?? null;
}

export async function controlSimulation(
  matchId: string,
  action: "start" | "pause" | "step" | "reset",
) {
  if (action === "step") return stepMatch(matchId);
  if (action === "start" || action === "pause") {
    const res = await getPool().query(
      "UPDATE matches SET sim_running = $2 WHERE id = $1 RETURNING *",
      [matchId, action === "start"],
    );
    return res.rows[0] ?? null;
  }
  const res = await getPool().query(
    `UPDATE matches SET cycle = cycle + 1, innings = 1, current_over = 1,
     delivery_index = 0, script_id = (script_id % 3) + 1
     WHERE id = $1 RETURNING *`,
    [matchId],
  );
  return res.rows[0] ?? null;
}

