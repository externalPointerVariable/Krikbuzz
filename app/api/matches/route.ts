import { asc } from "drizzle-orm";
import { connection, NextResponse } from "next/server";
import { matches } from "@/db/schema";
import { getDb } from "@/lib/db";

export async function GET() {
  await connection();
  const rows = await getDb().select().from(matches).orderBy(asc(matches.id));
  return NextResponse.json(
    {
      matches: rows.map((m) => ({
        ...m,
        current_over: m.currentOver,
        script_id: m.scriptId,
        delivery_index: m.deliveryIndex,
        last_seq: m.lastSeq,
        sim_running: m.simRunning,
      })),
    },
    { status: 200 },
  );
}
