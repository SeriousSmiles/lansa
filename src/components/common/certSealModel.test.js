import { describe, it, expect } from 'bun:test';
import { orderSectors, sealsFor, sealsLabel, sealPasses } from "./certSealModel";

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

describe("public certification achievements", () => {
  it("shows one badge per passed exam with the latest pass date", () => {
    expect(sealPasses([
      { sector: "office", date_issued: "2025-10-20T00:00:00Z" },
      { sector: "digital", date_issued: "2025-11-24T00:00:00Z" },
      { sector: "office", date_issued: "2026-06-03T00:00:00Z" },
      { sector: "unknown", date_issued: "2026-01-01T00:00:00Z" },
    ])).toEqual([
      { sector: "office", date: "2026-06-03T00:00:00Z" },
      { sector: "digital", date: "2025-11-24T00:00:00Z" },
    ]);
  });
  it("shows no badge for someone who has not passed an exam", () => {
    expect(sealPasses([])).toEqual([]);
    expect(sealPasses(null)).toEqual([]);
  });
});
