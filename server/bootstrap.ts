import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { matches, users } from "@/db/schema";
import { hashPassword } from "@/lib/auth/password";
import { getDb, getPool } from "@/lib/db";
import { getServerEnv } from "@/lib/env";

export function validateRuntimeEnv(): void {
  const e = getServerEnv();
  const dbUrl = e.DATABASE_URL;
  if (!dbUrl) {
    throw new Error("[env] DATABASE_URL is required at runtime");
  }
  if (!e.JWT_SECRET) {
    if (e.NODE_ENV === "production") throw new Error("[env] JWT_SECRET is required in production");
    console.warn("[env] JWT_SECRET not set; using insecure fallback");
  }
  if (existsSync("/.dockerenv") && /localhost|127\.0\.0\.1|::1/.test(dbUrl)) {
    console.warn("[env] DATABASE_URL points to localhost inside Docker; use service hostname");
  }
}

export async function ensureDbReady(maxAttempts = 6): Promise<void> {
  const schemaPath = resolve(process.cwd(), "db/schema.sql");
  const schemaSql = await readFile(schemaPath, "utf8");

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await getPool().query("SELECT 1");
      await getPool().query(schemaSql);
      const db = getDb();
      const e = getServerEnv();
      const adminEmail = (e.ADMIN_EMAIL || "admin@krikbuzz.local").toLowerCase();
      const adminPass = e.ADMIN_PASSWORD || "admin12345";
      await db
        .insert(users)
        .values({ email: adminEmail, name: "Admin", passwordHash: await hashPassword(adminPass), role: "admin" })
        .onConflictDoNothing({ target: users.email });
      await db
        .insert(users)
        .values({ email: "fan@krikbuzz.local", name: "Test Fan", passwordHash: await hashPassword("fan12345"), role: "fan" })
        .onConflictDoNothing({ target: users.email });
      await db
        .insert(matches)
        .values({ id: "demo", title: "India vs Australia · T20 WC 2026", status: "live", cycle: 1, innings: 1, currentOver: 1, scriptId: 1 })
        .onConflictDoNothing({ target: matches.id });
      console.log("[db] Schema and seed verified");
      return;
    } catch (err) {
      const msg = (err as Error).message;
      if (attempt === maxAttempts) throw new Error(`[db] Failed after ${maxAttempts} attempts: ${msg}`);
      const delay = Math.min(1000 * 2 ** (attempt - 1), 10_000);
      console.warn(`[db] Not ready (attempt ${attempt}/${maxAttempts}): ${msg}; retrying in ${delay}ms`);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
}
