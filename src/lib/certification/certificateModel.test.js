import { describe, expect, it } from "vitest";
import { certCategoryBars, certIssuedOn, certLevelLabel, certNameSize, certSector, certVerifyLabel } from "./certificateModel";

describe("certificate documents", () => {
  it("shows the four categories in a fixed order with scores kept between 0 and 100", () => {
    const bars = certCategoryBars({ applied_thinking: 100, mindset: 97.6, performance_habits: 140, workplace_intelligence: 70 });
    expect(bars.map((b) => b.label)).toEqual(["Mindset", "Workplace intelligence", "Performance habits", "Applied thinking"]);
    expect(bars.map((b) => b.score)).toEqual([98, 70, 100, 100]);
  });
  it("dates a certificate in Curaçao time", () => {
    expect(certIssuedOn("2026-12-09T02:30:00Z")).toBe("8 December 2026");
    expect(certIssuedOn("")).toBe("");
  });
  it("gives each sector its own colour and never a blank name", () => {
    expect(new Set(["office", "service", "technical", "digital"].map((s) => certSector(s).accent)).size).toBe(4);
    expect(certSector("").name).toBe("Professional");
  });
  it("labels the level and the verification address", () => {
    expect(certLevelLabel("high_performer")).toBe("High performer");
    expect(certLevelLabel("standard")).toBe("Certified");
    expect(certVerifyLabel("LANSABC1234567")).toBe("lansa.online/verify/LANSABC1234567");
  });
  it("shrinks long names", () => {
    expect(certNameSize("Ana Maria")).toBeGreaterThan(certNameSize("Maria Fernanda de la Concepción Martina-Wout"));
  });
});
