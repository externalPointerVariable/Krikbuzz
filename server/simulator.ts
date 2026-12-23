import { Client } from "pg";
import { getPool } from "@/lib/db";
import { stepMatch } from "./ball-repo";

const DEFAULT_BALL_MS = 2500;
const AUTO_RESUME_MS = 30_000;
const LEADER_LOCK_ID = 90210;

const globalForSim = globalThis as unknown as {
  __simStarted?: boolean;
  __pausedAt?: number | null;
  __leaderClient?: Client;
};

async function ensureLeader(): Promise<boolean> {
  if (!globalForSim.__leaderClient) {
    const client = new Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    globalForSim.__leaderClient = client;
  }
  const res = await globalForSim.__leaderClient.query<{ locked: boolean }>(
    "SELECT pg_try_advisory_lock($1) AS locked",
    [LEADER_LOCK_ID],
  );
  return Boolean(res.rows[0]?.locked);
}

export function startSimulator(): void {
  if (globalForSim.__simStarted || !process.env.DATABASE_URL) return;
  globalForSim.__simStarted = true;
  const intervalMs = Number.parseInt(process.env.BALL_MS || `${DEFAULT_BALL_MS}`, 10);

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
      await stepMatch("demo");
    } catch (err) {
      console.error("Simulator tick error:", err);
    }
  }, intervalMs);
}
