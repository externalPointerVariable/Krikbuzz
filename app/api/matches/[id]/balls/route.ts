import { NextResponse } from "next/server";
import { query } from "@/lib/db";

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

  const res = await query(
    `SELECT * FROM balls
     WHERE match_id = $1 AND seq > $2
     ORDER BY seq ASC`,
    [id, since],
  );
  return NextResponse.json({ balls: res.rows }, { status: 200 });
}

