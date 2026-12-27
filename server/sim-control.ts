import { eq, sql } from "drizzle-orm";
import { matches } from "@/db/schema";
import { getDb } from "@/lib/db";
import { stepMatch } from "./ball-repo";

export type SimAction = "start" | "pause" | "step" | "reset";

export async function controlSimulation(matchId: string, action: SimAction) {
  if (action === "step") return stepMatch(matchId);
  const db = getDb();
  if (action === "start" || action === "pause") {
    const [row] = await db
      .update(matches)
      .set({ simRunning: action === "start" })
      .where(eq(matches.id, matchId))
      .returning();
    return row ?? null;
  }
  const [row] = await db
    .update(matches)
    .set({
      cycle: sql`${matches.cycle} + 1`,
      innings: 1,
      currentOver: 1,
      deliveryIndex: 0,
      scriptId: sql`(${matches.scriptId} % 3) + 1`,
    })
    .where(eq(matches.id, matchId))
    .returning();
  return row ?? null;
}
