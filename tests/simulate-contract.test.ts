import { beforeEach, describe, expect, it, vi } from "vitest";
import { signToken } from "@/lib/auth/jwt";

const controlMock = vi.fn();

vi.mock("@/server/sim-control", () => ({
  controlSimulation: (...args: unknown[]) => controlMock(...args),
}));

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

describe("POST /api/matches/:id/simulate contract", () => {
  beforeEach(() => controlMock.mockReset());

  it("enforces 401/403/404/200 and calls controlSimulation", async () => {
    const ctx = { params: Promise.resolve({ id: "demo" }) };
    expect((await simulate(jsonReq("http://localhost/api/matches/demo/simulate", { action: "start" }), ctx)).status).toBe(401);

    const fanToken = await signToken({ id: "fan-1", email: "fan@example.com", name: "Fan", role: "fan" });
    expect((await simulate(jsonReq("http://localhost/api/matches/demo/simulate", { action: "start" }, fanToken), ctx)).status).toBe(403);
    expect(controlMock).not.toHaveBeenCalled();

    const adminToken = await signToken({ id: "admin-1", email: "admin@example.com", name: "Admin", role: "admin" });
    controlMock.mockResolvedValueOnce(null);
    expect((await simulate(jsonReq("http://localhost/api/matches/demo/simulate", { action: "pause" }, adminToken), ctx)).status).toBe(404);

    controlMock.mockResolvedValueOnce({ id: "demo" });
    const adminRes = await simulate(jsonReq("http://localhost/api/matches/demo/simulate", { action: "start" }, adminToken), ctx);
    expect(adminRes.status).toBe(200);
    expect(await adminRes.json()).toEqual({ ok: true, matchId: "demo", action: "start" });
    expect(controlMock).toHaveBeenCalledWith("demo", "start");
  });
});
