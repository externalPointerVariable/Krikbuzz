import { beforeEach, describe, expect, it, vi } from "vitest";
import { signToken } from "@/lib/auth/jwt";
import { GET as me } from "@/app/api/auth/me/route";
import { resolveAuthSession } from "@/lib/auth/client-session";
import { useAuthStore } from "@/lib/stores/auth-store";

describe("GET /api/auth/me & resolveAuthSession", () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    useAuthStore.setState({ token: null, user: null, authStatus: "checking" });
  });

  it("returns 401 without a valid Bearer JWT and 200 with one", async () => {
    expect((await me(new Request("http://localhost/api/auth/me"))).status).toBe(401);
    expect(
      (await me(new Request("http://localhost/api/auth/me", { headers: { Authorization: "Bearer bad" } }))).status,
    ).toBe(401);

    const user = { id: "u1", email: "fan@example.com", name: "Fan", role: "fan" as const };
    const token = await signToken(user);
    const res = await me(new Request("http://localhost/api/auth/me", { headers: { Authorization: `Bearer ${token}` } }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ user });
  });

  it("clears orphan user when no token is stored", async () => {
    const user = { id: "u1", email: "fan@example.com", name: "Fan", role: "fan" as const };
    useAuthStore.setState({ token: null, user, authStatus: "checking" });
    vi.spyOn(useAuthStore.persist, "rehydrate").mockResolvedValue(undefined);
    await resolveAuthSession();
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().authStatus).toBe("unauthenticated");
  });

  it("clears token on 401 or non-OK 500 and refreshes user on 200", async () => {
    const user = { id: "u1", email: "fan@example.com", name: "Fan", role: "fan" as const };
    vi.spyOn(useAuthStore.persist, "rehydrate").mockResolvedValue(undefined);

    useAuthStore.setState({ token: "expired", user, authStatus: "checking" });
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 401 })));
    await resolveAuthSession();
    expect(useAuthStore.getState().token).toBeNull();
    expect(useAuthStore.getState().authStatus).toBe("unauthenticated");

    useAuthStore.setState({ token: "stale", user, authStatus: "checking" });
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 500 })));
    await resolveAuthSession();
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().authStatus).toBe("unauthenticated");

    useAuthStore.setState({ token: "good", user: null, authStatus: "checking" });
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ user }, { status: 200 })));
    await resolveAuthSession();
    expect(useAuthStore.getState().user).toEqual(user);
    expect(useAuthStore.getState().authStatus).toBe("authenticated");
  });

  it("keeps persisted user when offline (fetch throws)", async () => {
    const user = { id: "u1", email: "fan@example.com", name: "Fan", role: "fan" as const };
    useAuthStore.setState({ token: "good", user, authStatus: "checking" });
    vi.spyOn(useAuthStore.persist, "rehydrate").mockResolvedValue(undefined);
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));

    await resolveAuthSession();
    expect(useAuthStore.getState().user).toEqual(user);
    expect(useAuthStore.getState().authStatus).toBe("authenticated");
  });
});
