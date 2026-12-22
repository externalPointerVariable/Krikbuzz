import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { query, getPool } from "../lib/db";
import { hashPassword } from "../lib/auth/password";

async function seed() {
  const schemaPath = resolve(process.cwd(), "db/schema.sql");
  const schemaSql = await readFile(schemaPath, "utf8");
  await query(schemaSql);

  const adminEmail = process.env.ADMIN_EMAIL || "admin@krikbuzz.local";
  const adminPassword = process.env.ADMIN_PASSWORD || "admin12345";
  const adminHash = await hashPassword(adminPassword);

  await query(
    `INSERT INTO users (email, name, password_hash, role)
     VALUES ($1, $2, $3, 'admin')
     ON CONFLICT (email) DO NOTHING`,
    [adminEmail.toLowerCase(), "Admin", adminHash],
  );

  const fanHash = await hashPassword("fan12345");
  await query(
    `INSERT INTO users (email, name, password_hash, role)
     VALUES ($1, $2, $3, 'fan')
     ON CONFLICT (email) DO NOTHING`,
    ["fan@krikbuzz.local", "Test Fan", fanHash],
  );

  await query(
    `INSERT INTO matches (id, title, status, cycle, innings, current_over, script_id)
     VALUES ('demo', 'IND vs AUS · T20 Demo', 'live', 1, 1, 1, 1)
     ON CONFLICT (id) DO NOTHING`,
  );

  console.log("Seed completed.");
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(() => getPool().end().catch(() => {}));
