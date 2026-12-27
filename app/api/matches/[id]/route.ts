import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { balls, matches } from "@/db/schema";
import { getMatchConditions } from "@/lib/cricket/conditions";
import { getDb } from "@/lib/db";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const db = getDb();
  const [match] = await db.select().from(matches).where(eq(matches.id, id)).limit(1);
  if (!match) {
    return NextResponse.json({ error: "Match not found" }, { status: 404 });
  }

  const [latest] = await db
    .select()
    .from(balls)
    .where(eq(balls.matchId, id))
    .orderBy(desc(balls.seq))
    .limit(1);

  const conditions = getMatchConditions(match.scriptId, match.cycle);
  return NextResponse.json(
    { match, latestBall: latest ?? null, conditions },
    { status: 200 },
  );
}
