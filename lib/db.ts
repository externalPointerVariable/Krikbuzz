import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../db/schema";
import { getServerEnv } from "./env";

export type DbClient = NodePgDatabase<typeof schema>;
export type DbTx = Parameters<Parameters<DbClient["transaction"]>[0]>[0];

const globalForDb = globalThis as unknown as {
  __pgPool?: Pool;
  __drizzleDb?: DbClient;
};

export function pgSslConfig(connectionString: string) {
  const isLocal = /localhost|127\.0\.0\.1|@postgres[:/]/i.test(connectionString);
  return isLocal ? undefined : { rejectUnauthorized: false };
}

export function getPool(): Pool {
  if (!globalForDb.__pgPool) {
    const connectionString = getServerEnv().DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not set");
    const pool = new Pool({
      connectionString,
      ssl: pgSslConfig(connectionString),
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
    pool.on("error", (err) => console.error("[db] Idle pool error:", err.message));
    globalForDb.__pgPool = pool;
  }
  return globalForDb.__pgPool;
}

export function getDb(): DbClient {
  if (!globalForDb.__drizzleDb) {
    globalForDb.__drizzleDb = drizzle(getPool(), { schema });
  }
  return globalForDb.__drizzleDb;
}
