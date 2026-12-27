import { describe, expect, it } from "vitest";
import { getMatchConditions } from "@/lib/cricket/conditions";

describe("lib/cricket/conditions", () => {
  it("generates stadium, country, pitch_type and realistic weather per cycle", () => {
    const c1 = getMatchConditions(1, 1);
    const c2 = getMatchConditions(1, 2);

    expect(c1.stadium.name.length).toBeGreaterThan(3);
    expect(["India", "Sri Lanka"]).toContain(c1.stadium.country);
    expect(["batting", "pace", "spin", "balanced"]).toContain(c1.stadium.pitch_type);
    expect(c1.humidityPct).toBeGreaterThanOrEqual(42);
    expect(c1.humidityPct).toBeLessThanOrEqual(90);
    expect(c1.windSpeedKmh).toBeGreaterThanOrEqual(6);
    expect(c1.windSpeedKmh).toBeLessThanOrEqual(28);
    expect(["Low", "Moderate", "High"]).toContain(c1.dewFactor);
    expect(c1.humidityPct !== c2.humidityPct || c1.stadium.name !== c2.stadium.name).toBe(true);
  });
});
