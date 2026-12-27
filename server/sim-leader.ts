import { Client } from "pg";
import { pgSslConfig } from "@/lib/db";
import { getServerEnv } from "@/lib/env";

const LEADER_LOCK_ID = 90210;

const globalForLeader = globalThis as unknown as {
  __leaderClient?: Client;
  __isLeader?: boolean;
};

export async function ensureLeader(): Promise<boolean> {
  if (!globalForLeader.__leaderClient) {
    const connectionString = getServerEnv().DATABASE_URL!;
    const client = new Client({ connectionString, ssl: pgSslConfig(connectionString) });
    const reset = () => {
      globalForLeader.__leaderClient = undefined;
      globalForLeader.__isLeader = false;
    };
    client.on("error", reset);
    client.on("end", reset);
    await client.connect();
    globalForLeader.__leaderClient = client;
  }
  if (globalForLeader.__isLeader) return true;
  const res = await globalForLeader.__leaderClient.query<{ locked: boolean }>(
    "SELECT pg_try_advisory_lock($1) AS locked",
    [LEADER_LOCK_ID],
  );
  globalForLeader.__isLeader = Boolean(res.rows[0]?.locked);
  console.log(globalForLeader.__isLeader ? "[sim] Acquired leader lock" : "[sim] Waiting for leader lock");
  return globalForLeader.__isLeader;
}

export async function releaseLeader(): Promise<void> {
  await globalForLeader.__leaderClient?.end().catch(() => {});
  globalForLeader.__leaderClient = undefined;
  globalForLeader.__isLeader = false;
}
