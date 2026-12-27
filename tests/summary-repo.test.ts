import { beforeEach, describe, expect, it, vi } from "vitest";

const callLlm = vi.hoisted(() => vi.fn(async () => "A tidy innings of 165."));
vi.mock("@/lib/llm", () => ({ callLlm }));
vi.mock("@/lib/db", () => ({
  getDb: () => ({
    select: () => ({ from: () => ({ where: async () => [] }) }),
    insert: () => ({ values: () => ({ onConflictDoNothing: async () => {} }) }),
  }),
}));
vi.mock("@/server/summary-stats", () => ({
  buildSummaryHighlights: async () => ({ highlights: ["Total: 165"], allowedNumbers: new Set(["165"]) }),
}));

import { announceViewer } from "@/server/bus";
import { generateInningsSummary } from "@/server/summary-repo";

describe("innings summary", () => {
  beforeEach(() => callLlm.mockClear());

  it("uses its highlights when nobody is watching, and the LLM when someone is", async () => {
    expect((await generateInningsSummary("demo", 5, 1)).summary).toBe("Innings 1 wrap: Total: 165.");
    expect(callLlm).not.toHaveBeenCalled();

    announceViewer("demo");
    expect((await generateInningsSummary("demo", 5, 1)).summary).toBe("A tidy innings of 165.");
  });
});
