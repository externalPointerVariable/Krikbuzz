import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { authPersistStorage } from "@/lib/stores/auth-storage";
import { getServerEnv } from "@/lib/env";

describe("lib/stores/auth-storage", () => {
  it("validates persisted auth payloads and discards corrupt data", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
      },
    });

    const valid = {
      state: { token: "tok-1", user: { id: "u1", email: "a@b.com", name: "Fan", role: "fan" as const } },
      version: 1,
    };
    authPersistStorage.setItem("krikbuzz-auth", valid);
    expect(authPersistStorage.getItem("krikbuzz-auth")).toEqual(valid);

    store.set("krikbuzz-auth", JSON.stringify({ state: { token: "tok", user: { role: "superadmin" } } }));
    expect(authPersistStorage.getItem("krikbuzz-auth")).toBeNull();

    store.set("krikbuzz-auth", JSON.stringify({ state: { token: null, user: valid.state.user } }));
    expect(authPersistStorage.getItem("krikbuzz-auth")).toBeNull();

    store.set("krikbuzz-auth", "{broken-json");
    expect(authPersistStorage.getItem("krikbuzz-auth")).toBeNull();

    authPersistStorage.removeItem("krikbuzz-auth");
    expect(authPersistStorage.getItem("krikbuzz-auth")).toBeNull();
    vi.unstubAllGlobals();
  });
});

describe("lib/env", () => {
  it("reads server env dynamically through getServerEnv", () => {
    const prev = process.env.BALL_MS;
    process.env.BALL_MS = "1200";
    expect(String(getServerEnv().BALL_MS)).toBe("1200");
    if (prev === undefined) delete process.env.BALL_MS;
    else process.env.BALL_MS = prev;
  });

  it("lists the same variables, in the same order, as .env.example", () => {
    const names = (file: string, pattern: RegExp) => [...readFileSync(file, "utf8").matchAll(pattern)].map((m) => m[1]);
    const example = names(".env.example", /^([A-Z_]+)=/gm);
    expect(names("lib/env.ts", /^ +([A-Z_]+): z\./gm)).toEqual([...example, "NODE_ENV", "VITEST"]);
    expect(names("lib/env.ts", /^ +([A-Z_]+): process\.env/gm)).toEqual([...example, "NODE_ENV", "VITEST"]);
  });
});
