import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { signToken } from "@/lib/auth/jwt";
import type { UserRow } from "@/lib/auth/users";

const users = new Map<string, UserRow>();

vi.mock("@/lib/auth/users", () => ({
  createFanUser: vi.fn(async (input: { email: string; name: string; passwordHash: string }) => {
    if (users.has(input.email)) {
      const err = new Error("duplicate key") as Error & { code: string };
      err.code = "23505";
      throw err;
    }
    const row: UserRow = {
      id: randomUUID(),
      email: input.email,
      name: input.name,
      password_hash: input.passwordHash,
      role: "fan",
    };
    users.set(input.email, row);
    return { id: row.id, email: row.email, name: row.name, role: row.role };
  }),
  findUserByEmail: vi.fn(async (email: string) => users.get(email) ?? null),
}));

import { POST as signup } from "@/app/api/auth/signup/route";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as simulate } from "@/app/api/matches/[id]/simulate/route";

const jsonReq = (url: string, body: unknown, token?: string) =>
  new Request(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });

describe("Phase 1 Auth & Role Contract", () => {
  beforeEach(() => users.clear());

  it("signs up a fan (201), ignores role:'admin', and blocks duplicates (409)", async () => {
    const res = await signup(
      jsonReq("http://localhost/api/auth/signup", {
        email: "fan@example.com",
        name: "Fan One",
        password: "password123",
        role: "admin",
      }),
    );
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.token).toBeTypeOf("string");
    expect(data.user.role).toBe("fan");
    expect(data.user.password_hash).toBeUndefined();

    const dup = await signup(
      jsonReq("http://localhost/api/auth/signup", {
        email: "fan@example.com",
        name: "Fan Dup",
        password: "password123",
      }),
    );
    expect(dup.status).toBe(409);
  });

  it("logs in (200) and rejects bad password (401)", async () => {
    await signup(
      jsonReq("http://localhost/api/auth/signup", {
        email: "user@example.com",
        name: "User",
        password: "secret123",
      }),
    );

    const ok = await login(
      jsonReq("http://localhost/api/auth/login", { email: "user@example.com", password: "secret123" }),
    );
    expect(ok.status).toBe(200);
    expect((await ok.json()).token).toBeTypeOf("string");

    const bad = await login(
      jsonReq("http://localhost/api/auth/login", { email: "user@example.com", password: "wrong" }),
    );
    expect(bad.status).toBe(401);
  });

  it("enforces 401/403/200 on POST /api/matches/:id/simulate", async () => {
    const ctx = { params: Promise.resolve({ id: "demo" }) };
    expect((await simulate(jsonReq("http://localhost/api/matches/demo/simulate", { action: "start" }), ctx)).status).toBe(401);

    const fanToken = await signToken({ id: "fan-1", email: "fan@example.com", name: "Fan", role: "fan" });
    expect((await simulate(jsonReq("http://localhost/api/matches/demo/simulate", { action: "start" }, fanToken), ctx)).status).toBe(403);

    const adminToken = await signToken({ id: "admin-1", email: "admin@example.com", name: "Admin", role: "admin" });
    const adminRes = await simulate(jsonReq("http://localhost/api/matches/demo/simulate", { action: "start" }, adminToken), ctx);
    expect(adminRes.status).toBe(200);
    expect(await adminRes.json()).toEqual({ ok: true, matchId: "demo", action: "start" });
  });
});
