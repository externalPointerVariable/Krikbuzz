import { randomUUID } from "node:crypto";
import type { QueryResult, QueryResultRow } from "pg";
import { setQueryRunner } from "@/lib/db";
import type { UserRow } from "@/lib/auth/users";

export function installMockDb() {
  const users = new Map<string, UserRow>();

  setQueryRunner(async <T extends QueryResultRow>(text: string, params: unknown[] = []) => {
    if (text.includes("INSERT INTO users")) {
      const [email, name, passwordHash] = params as [string, string, string];
      if (users.has(email)) {
        const err = new Error("duplicate key") as Error & { code: string };
        err.code = "23505";
        throw err;
      }
      const row: UserRow = {
        id: randomUUID(),
        email,
        name,
        password_hash: passwordHash,
        role: "fan",
      };
      users.set(email, row);
      return {
        rows: [{ id: row.id, email: row.email, name: row.name, role: row.role }],
        rowCount: 1,
      } as unknown as QueryResult<T>;
    }

    if (text.includes("FROM users")) {
      const [email] = params as [string];
      const row = users.get(email);
      return { rows: row ? [row] : [], rowCount: row ? 1 : 0 } as unknown as QueryResult<T>;
    }

    return { rows: [], rowCount: 0 } as unknown as QueryResult<T>;
  });

  return { users, reset: () => users.clear() };
}
