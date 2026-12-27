import { eq } from "drizzle-orm";
import { Client } from "pg";
import { matches } from "@/db/schema";
import { getDb, pgSslConfig } from "@/lib/db";
import { stepMatch } from "./ball-repo";

const DEFAULT_BALL_MS = 2500;
const AUTO_RESUME_MS = 30_000;
const LEADER_LOCK_ID = 90210;

const globalForSim = globalThis as unknown as {
  __simTimer?: ReturnType<typeof setInterval>;
  __pausedAt?: number | null;
  __leaderClient?: Client;
  __isLeader?: boolean;
  __simBackoffUntil?: number;
  __simErrors?: number;
};

async function ensureLeader(): Promise<boolean> {
  if (!globalForSim.__leaderClient) {
    const connectionString = process.env.DATABASE_URL!;
    const client = new Client({ connectionString, ssl: pgSslConfig(connectionString) });
    const reset = () => {
      globalForSim.__leaderClient = undefined;
      globalForSim.__isLeader = false;
    };
    client.on("error", reset);
    client.on("end", reset);
    await client.connect();
    globalForSim.__leaderClient = client;
  }
  if (globalForSim.__isLeader) return true;
  const res = await globalForSim.__leaderClient.query<{ locked: boolean }>(
    "SELECT pg_try_advisory_lock($1) AS locked",
    [LEADER_LOCK_ID],
  );
  globalForSim.__isLeader = Boolean(res.rows[0]?.locked);
  console.log(globalForSim.__isLeader ? "[sim] Acquired leader lock" : "[sim] Waiting for leader lock");
  return globalForSim.__isLeader;
}

export function startSimulator(): void {
  if (globalForSim.__simTimer || !process.env.DATABASE_URL) return;
  const intervalMs = Number.parseInt(process.env.BALL_MS || `${DEFAULT_BALL_MS}`, 10);
  console.log(`[sim] Loop started (${intervalMs}ms)`);

  globalForSim.__simTimer = setInterval(async () => {
    if (globalForSim.__simBackoffUntil && Date.now() < globalForSim.__simBackoffUntil) return;
    try {
      if (!(await ensureLeader())) return;
      const db = getDb();
      const [row] = await db.select({ simRunning: matches.simRunning }).from(matches).where(eq(matches.id, "demo"));
      globalForSim.__simErrors = 0;
      if (!row) return;
      if (!row.simRunning) {
        if (!globalForSim.__pausedAt) globalForSim.__pausedAt = Date.now();
        else if (Date.now() - globalForSim.__pausedAt >= AUTO_RESUME_MS) {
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
  await globalForSim.__leaderClient?.end().catch(() => {});
  globalForSim.__leaderClient = undefined;
  globalForSim.__isLeader = false;
}
