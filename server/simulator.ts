import { Client } from "pg";
import { getPool, pgSslConfig } from "@/lib/db";
import { stepMatch } from "./ball-repo";

const DEFAULT_BALL_MS = 2500;
const AUTO_RESUME_MS = 30_000;
const LEADER_LOCK_ID = 90210;

const globalForSim = globalThis as unknown as {
  __simStarted?: boolean;
  __pausedAt?: number | null;
  __leaderClient?: Client;
  __isLeader?: boolean;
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
  console.log(
    globalForSim.__isLeader
      ? "[sim] Acquired leader lock"
      : "[sim] Waiting for leader lock (held by another session)",
  );
  return globalForSim.__isLeader;
}

export function startSimulator(): void {
  if (globalForSim.__simStarted) return;
  if (!process.env.DATABASE_URL) {
    console.warn("[sim] DATABASE_URL missing; simulator disabled");
    return;
  }
  globalForSim.__simStarted = true;
  const intervalMs = Number.parseInt(process.env.BALL_MS || `${DEFAULT_BALL_MS}`, 10);
  console.log(`[sim] Loop started (${intervalMs}ms)`);

  setInterval(async () => {
    try {
      if (!(await ensureLeader())) return;
      const res = await getPool().query("SELECT sim_running FROM matches WHERE id = 'demo'");
      const row = res.rows[0];
      if (!row) return;
      if (!row.sim_running) {
        if (!globalForSim.__pausedAt) globalForSim.__pausedAt = Date.now();
        else if (Date.now() - globalForSim.__pausedAt >= AUTO_RESUME_MS) {
          await getPool().query("UPDATE matches SET sim_running = true WHERE id = 'demo'");
          globalForSim.__pausedAt = null;
        }
        return;
      }
      globalForSim.__pausedAt = null;
      const ball = await stepMatch("demo");
      if (ball) console.log(`[sim] seq=${ball.seq} over=${ball.over_no}.${ball.ball_no}`);
    } catch (err) {
      console.error("[sim] Tick error:", err);
    }
  }, intervalMs);
}
