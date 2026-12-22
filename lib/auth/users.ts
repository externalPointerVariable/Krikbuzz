import { query } from "../db";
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
  const res = await query<AuthUser>(
    `INSERT INTO users (email, name, password_hash, role)
     VALUES ($1, $2, $3, 'fan')
     RETURNING id, email, name, role`,
    [input.email, input.name, input.passwordHash],
  );
  return res.rows[0];
}

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  const res = await query<UserRow>(
    `SELECT id, email, name, password_hash, role
     FROM users
     WHERE email = $1
     LIMIT 1`,
    [email],
  );
  return res.rows[0] ?? null;
}
