import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { matches, users } from "../db/schema";
import { getDb, getPool } from "../lib/db";
import { getServerEnv } from "../lib/env";
import { hashPassword } from "../lib/auth/password";

async function seed() {
  const schemaPath = resolve(process.cwd(), "db/schema.sql");
  const schemaSql = await readFile(schemaPath, "utf8");
  await getPool().query(schemaSql);

  const db = getDb();
  const e = getServerEnv();
  const adminEmail = (e.ADMIN_EMAIL || "admin@krikbuzz.local").toLowerCase();
  const adminPassword = e.ADMIN_PASSWORD || "admin12345";

  await db
    .insert(users)
    .values({ email: adminEmail, name: "Admin", passwordHash: await hashPassword(adminPassword), role: "admin" })
    .onConflictDoNothing({ target: users.email });

  await db
    .insert(users)
    .values({ email: "fan@krikbuzz.local", name: "Test Fan", passwordHash: await hashPassword("fan12345"), role: "fan" })
    .onConflictDoNothing({ target: users.email });

  await db
    .insert(matches)
    .values({ id: "demo", title: "India vs Australia · T20 WC 2026", status: "live", cycle: 1, innings: 1, currentOver: 1, scriptId: 1 })
    .onConflictDoNothing({ target: matches.id });

  console.log("Seed completed.");
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(() => getPool().end().catch(() => {}));
