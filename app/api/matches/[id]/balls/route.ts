import { and, asc, eq, gt } from "drizzle-orm";
import { NextResponse } from "next/server";
import { balls } from "@/db/schema";
import { getDb } from "@/lib/db";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const url = new URL(req.url);
  const rawSince = url.searchParams.get("since");
  const since = rawSince ? Number.parseInt(rawSince, 10) : 0;
  if (Number.isNaN(since) || since < 0) {
    return NextResponse.json({ error: "Invalid since parameter" }, { status: 400 });
  }

  const rows = await getDb()
    .select()
    .from(balls)
    .where(and(eq(balls.matchId, id), gt(balls.seq, since)))
    .orderBy(asc(balls.seq));

  return NextResponse.json(
    {
      balls: rows.map((r) => ({
        ...r,
        over_no: r.overNo,
        ball_no: r.ballNo,
        non_striker: r.nonStriker,
        runs_bat: r.runsBat,
        extra_runs: r.extraRuns,
        extra_type: r.extraType,
        wicket_type: r.wicketType,
      })),
    },
    { status: 200 },
  );
}
