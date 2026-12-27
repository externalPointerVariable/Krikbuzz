import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";
import { useMatchStore } from "@/lib/stores/match-store";
import { cacheGet, cacheSet } from "@/lib/upstash";
import { encodeRespCommand, extractRespMessages } from "@/server/redis-bus";
import { extractRespBuffer } from "@/server/redis-resp";

describe("Phase 6 PWA, offline state, Upstash & Redis RESP2", () => {
  it("provides a valid installable PWA manifest", () => {
    const m = manifest();
    expect(m.name).toBe("Krikbuzz Live");
    expect(m.display).toBe("standalone");
    expect(m.icons?.[0]?.src).toBe("/icon.svg");
  });

  it("tracks offline/stale state in match store", () => {
    const s = useMatchStore.getState();
    s.setOffline(true);
    expect(useMatchStore.getState().isOffline).toBe(true);
    s.setOffline(false);
    expect(useMatchStore.getState().isOffline).toBe(false);
  });

  it("caches and retrieves values via lib/upstash in-memory fallback", async () => {
    await cacheSet("test:key:1", "Answer 42", 60);
    expect(await cacheGet("test:key:1")).toBe("Answer 42");
    expect(await cacheGet("test:missing")).toBeNull();
  });

  it("encodes and parses Redis RESP2 message and pmessage frames", () => {
    const wire = encodeRespCommand(["PUBLISH", "krikbuzz:demo", '{"type":"hb"}']);
    expect(wire).toContain("*3\r\n$7\r\nPUBLISH\r\n");

    const msgFrame = '*3\r\n$7\r\nmessage\r\n$13\r\nkrikbuzz:demo\r\n$13\r\n{"type":"hb"}\r\n';
    expect(extractRespMessages(msgFrame)).toEqual({ messages: ['{"type":"hb"}'], rest: "" });

    const pmsgFrame = '*4\r\n$8\r\npmessage\r\n$10\r\nkrikbuzz:*\r\n$13\r\nkrikbuzz:demo\r\n$13\r\n{"type":"hb"}\r\n';
    const raw = Buffer.from(pmsgFrame, "utf8");
    const first = extractRespBuffer(raw.subarray(0, 28));
    expect(first.messages).toEqual([]);
    const second = extractRespBuffer(Buffer.concat([first.rest, raw.subarray(28)]));
    expect(second.messages).toEqual(['{"type":"hb"}']);
    expect(second.rest.length).toBe(0);
  });
});
