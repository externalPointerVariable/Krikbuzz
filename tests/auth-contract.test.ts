import { beforeEach, describe, expect, it } from "vitest";
import { POST as signup } from "@/app/api/auth/signup/route";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as simulate } from "@/app/api/matches/[id]/simulate/route";
import { signToken } from "@/lib/auth/jwt";
import { installMockDb } from "./helpers/mock-db";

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
  const db = installMockDb();
  beforeEach(() => db.reset());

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
      jsonReq("http://localhost/api/auth/login", {
        email: "user@example.com",
        password: "secret123",
      }),
    );
    expect(ok.status).toBe(200);
    expect((await ok.json()).token).toBeTypeOf("string");

    const bad = await login(
      jsonReq("http://localhost/api/auth/login", {
        email: "user@example.com",
        password: "wrong",
      }),
    );
    expect(bad.status).toBe(401);
  });

  it("enforces 401/403/200 on POST /api/matches/:id/simulate", async () => {
    const ctx = { params: Promise.resolve({ id: "demo" }) };

    const noAuth = await simulate(
      jsonReq("http://localhost/api/matches/demo/simulate", { action: "start" }),
      ctx,
    );
    expect(noAuth.status).toBe(401);

    const fanToken = await signToken({
      id: "fan-1",
      email: "fan@example.com",
      name: "Fan",
      role: "fan",
    });
    const fanRes = await simulate(
      jsonReq("http://localhost/api/matches/demo/simulate", { action: "start" }, fanToken),
      ctx,
    );
    expect(fanRes.status).toBe(403);

    const adminToken = await signToken({
      id: "admin-1",
      email: "admin@example.com",
      name: "Admin",
      role: "admin",
    });
    const adminRes = await simulate(
      jsonReq("http://localhost/api/matches/demo/simulate", { action: "start" }, adminToken),
      ctx,
    );
    expect(adminRes.status).toBe(200);
    expect(await adminRes.json()).toEqual({ ok: true, matchId: "demo", action: "start" });
  });
});
