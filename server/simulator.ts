import { eq } from "drizzle-orm";
import { matches } from "@/db/schema";
import { getDb } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import { stepMatch } from "./ball-repo";
import { ensureLeader, releaseLeader } from "./sim-leader";

const DEFAULT_BALL_MS = 2500;
const AUTO_RESUME_MS = 30_000;

const globalForSim = globalThis as unknown as {
  __simTimer?: ReturnType<typeof setInterval>;
  __pausedAt?: number | null;
  __simBackoffUntil?: number;
  __simErrors?: number;
};

export function startSimulator(): void {
  const e = getServerEnv();
  if (globalForSim.__simTimer || !e.DATABASE_URL) return;
  const intervalMs = Number(e.BALL_MS) || DEFAULT_BALL_MS;
  console.log(`[sim] Loop started (${intervalMs}ms)`);

  globalForSim.__simTimer = setInterval(async () => {
    if (globalForSim.__simBackoffUntil && Date.now() < globalForSim.__simBackoffUntil) return;
    try {
      if (!(await ensureLeader())) return;
      const db = getDb();
      const [row] = await db
        .select({ simRunning: matches.simRunning })
        .from(matches)
        .where(eq(matches.id, "demo"));
      globalForSim.__simErrors = 0;
      if (!row) return;
      if (!row.simRunning) {
        if (!globalForSim.__pausedAt) {
          globalForSim.__pausedAt = Date.now();
          return;
        }
        if (Date.now() - globalForSim.__pausedAt >= AUTO_RESUME_MS) {
          await db.update(matches).set({ simRunning: true }).where(eq(matches.id, "demo"));
          globalForSim.__pausedAt = null;
        }
        return;
      }
      globalForSim.__pausedAt = null;
      const ball = await stepMatch("demo");
      if (ball) console.log(`[sim] seq=${ball.seq} over=${ball.overNo}.${ball.ballNo}`);
    } catch (err) {
      const n = (globalForSim.__simErrors = (globalForSim.__simErrors ?? 0) + 1);
      const wait = Math.min(2000 * 2 ** (n - 1), 30_000);
      globalForSim.__simBackoffUntil = Date.now() + wait;
      console.error(`[sim] Tick error (backoff ${wait}ms):`, (err as Error).message);
    }
  }, intervalMs);
}

export async function stopSimulator(): Promise<void> {
  if (globalForSim.__simTimer) clearInterval(globalForSim.__simTimer);
  globalForSim.__simTimer = undefined;
  await releaseLeader();
}
