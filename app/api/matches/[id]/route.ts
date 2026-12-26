import { NextResponse } from "next/server";
import { getMatchConditions } from "@/lib/cricket/conditions";
import { query } from "@/lib/db";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const mRes = await query("SELECT * FROM matches WHERE id = $1 LIMIT 1", [id]);
  const match = mRes.rows[0];
  if (!match) {
    return NextResponse.json({ error: "Match not found" }, { status: 404 });
  }

  const bRes = await query(
    "SELECT * FROM balls WHERE match_id = $1 ORDER BY seq DESC LIMIT 1",
    [id],
  );
  const conditions = getMatchConditions(Number(match.script_id ?? 1), Number(match.cycle ?? 1));
  return NextResponse.json(
    { match, latestBall: bRes.rows[0] ?? null, conditions },
    { status: 200 },
  );
}
