import { eq } from "drizzle-orm";
import { users } from "@/db/schema";
import { getDb } from "../db";
import type { AuthUser, UserRole } from "./jwt";

export interface UserRow {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  role: UserRole;
}

export async function createFanUser(input: {
  email: string;
  name: string;
  passwordHash: string;
}): Promise<AuthUser> {
  const [row] = await getDb()
    .insert(users)
    .values({
      email: input.email,
      name: input.name,
      passwordHash: input.passwordHash,
      role: "fan",
    })
    .returning({ id: users.id, email: users.email, name: users.name, role: users.role });
  return row;
}

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  const [row] = await getDb()
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      password_hash: users.passwordHash,
      role: users.role,
    })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  return row ?? null;
}
