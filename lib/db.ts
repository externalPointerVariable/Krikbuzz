import { Pool, type QueryResult, type QueryResultRow } from "pg";

export type QueryRunner = <T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
) => Promise<QueryResult<T>>;

const globalForDb = globalThis as unknown as {
  __pgPool?: Pool;
  __queryRunner?: QueryRunner;
};

export function pgSslConfig(connectionString: string) {
  const isLocal = /localhost|127\.0\.0\.1|@postgres[:/]/i.test(connectionString);
  return isLocal ? undefined : { rejectUnauthorized: false };
}

export function getPool(): Pool {
  if (!globalForDb.__pgPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not set");
    globalForDb.__pgPool = new Pool({
      connectionString,
      ssl: pgSslConfig(connectionString),
    });
  }
  return globalForDb.__pgPool;
}

export function setQueryRunner(runner?: QueryRunner): void {
  globalForDb.__queryRunner = runner;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<QueryResult<T>> {
  if (globalForDb.__queryRunner) return globalForDb.__queryRunner<T>(text, params);
  return getPool().query<T>(text, params);
}
