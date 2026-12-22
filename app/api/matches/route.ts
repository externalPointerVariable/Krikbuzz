import { connection, NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET() {
  await connection();
  const res = await query(
    `SELECT id, title, status, cycle, innings, current_over, script_id,
            delivery_index, last_seq, sim_running
     FROM matches
     ORDER BY id ASC`,
  );
  return NextResponse.json({ matches: res.rows }, { status: 200 });
}
