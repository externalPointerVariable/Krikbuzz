import { describe, expect, it } from "vitest";
import { generateInningsScript } from "@/lib/cricket/scripts";
import { resolveNextDelivery } from "@/lib/cricket/cursor";

describe("Seeded match scripts & cursor rollover", () => {
  it("generates deterministic innings scripts for script 1..3", () => {
    const a = generateInningsScript(1, 1, null);
    const b = generateInningsScript(1, 1, null);
    expect(a.length).toBeGreaterThan(20);
    expect(a[a.length - 1].inningsOver).toBe(true);
    expect(a).toEqual(b);
  });

  it("advances innings 1 -> 2 and rolls over cycle with next script", () => {
    const inn1 = generateInningsScript(1, 1, null);
    const toInn2 = resolveNextDelivery({
      cycle: 1,
      innings: 1,
      script_id: 1,
      delivery_index: inn1.length,
    });
    expect(toInn2.nextCycle).toBe(1);
    expect(toInn2.nextInnings).toBe(2);
    expect(toInn2.nextDeliveryIndex).toBe(1);

    const target = inn1[inn1.length - 1].score.runs + 1;
    const inn2 = generateInningsScript(1, 2, target);
    const toNextCycle = resolveNextDelivery({
      cycle: 1,
      innings: 2,
      script_id: 1,
      delivery_index: inn2.length,
    });
    expect(toNextCycle.nextCycle).toBe(2);
    expect(toNextCycle.nextInnings).toBe(1);
    expect(toNextCycle.nextScriptId).toBe(2);
  });
});

