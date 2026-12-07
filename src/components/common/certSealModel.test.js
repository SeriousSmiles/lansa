import { describe, it, expect } from 'bun:test';
import { orderSectors, sealsFor, sealsLabel } from "./certSealModel";

describe("certification seals", () => {
  it("gives non-certified accounts no seal", () => {
    expect(sealsFor(false, ["office"])).toEqual([]);
    expect(sealsFor(undefined, [])).toEqual([]);
    expect(orderSectors(null)).toEqual([]);
  });
  it("shows one seal per passed exam, in a fixed order, without repeats", () => {
    expect(orderSectors(["digital", "office", "office", "unknown"])).toEqual(["office", "digital"]);
    expect(sealsFor(true, ["digital", "technical", "service", "office"])).toEqual(["office", "service", "technical", "digital"]);
  });
  it("gives a certified person without a recorded exam one general seal", () => {
    expect(sealsFor(true, [])).toEqual(["general"]);
    expect(sealsLabel(["general"])).toBe("LANSA certified");
    expect(sealsLabel(["office", "digital"])).toBe("LANSA certified: Office, Digital");
  });
});
