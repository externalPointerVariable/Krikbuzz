import { beforeEach, describe, expect, it } from "vitest";
import { checkRateLimit, resetRateLimits } from "@/lib/ratelimit";

describe("lib/ratelimit", () => {
  beforeEach(() => resetRateLimits());

  it("allows 5 requests in 10s and blocks the 6th, then allows after window", () => {
    let now = 1000;
    for (let i = 0; i < 5; i++) {
      expect(checkRateLimit("u1", 5, 10_000, now + i * 100)).toBe(true);
    }
    expect(checkRateLimit("u1", 5, 10_000, now + 600)).toBe(false);
    expect(checkRateLimit("u2", 5, 10_000, now + 600)).toBe(true);
    expect(checkRateLimit("u1", 5, 10_000, now + 10_001)).toBe(true);
  });
});
