import { describe, expect, it } from "vitest";
import { buildDossier, confirmedSignals, employerContext, fallbackSummary } from "./dossierModel";
import { sanitizeReply } from "../coach/coachModel";

const profile = {
  name: "Maya Martina", title: "Front Desk Agent", location: "Willemstad", visible_to_employers: true,
  skills: ["Guest service", { name: "Opera PMS" }], languages: ["Papiamentu", "English"],
  experiences: [{ title: "Receptionist", subtitle: "Blue Bay", period: "2024 - 2026", description: "private detail" }],
  professional_goal: "Lead a front office team", about_text: "I help guests feel at home.",
};
const signals = [
  { signal: "calm_under_pressure", mentions: 3 },
  { signal: "customer_care", mentions: 2 },
  { signal: "wants_growth", mentions: 1 },
  { signal: "made_up", mentions: 9 },
];

describe("coach labels", () => {
  it("count only after being noticed twice, and only from the fixed list", () => {
    expect(confirmedSignals(signals).map((s) => s.signal)).toEqual(["calm_under_pressure", "customer_care"]);
  });
  it("a coach reply can only carry labels from the fixed list, at most two", () => {
    const r = sanitizeReply({ message: "ok", quick_replies: [], blocks: [], topic: "other", signals: ["reliable", "she said her boss is rude", "reliable", "adaptable", "team_player"] });
    expect(r?.signals).toEqual(["reliable", "adaptable"]);
    expect(sanitizeReply({ message: "ok", quick_replies: [], blocks: [], topic: "other" })?.signals).toEqual([]);
  });
});

describe("candidate dossier", () => {
  it("is a short digest with first name only and confirmed labels", () => {
    const d = buildDossier(profile, [{ sector: "service", level: "standard" }], signals);
    expect(d.digest).toContain("First name: Maya");
    expect(d.digest).not.toContain("Martina");
    expect(d.digest).toContain("How they approach work: Stays calm under pressure; Cares about guests and customers");
    expect(d.digest).not.toContain("private detail");
    expect(d.tags).toEqual(expect.arrayContaining(["guest service", "opera pms", "cert:service", "mind:customer_care"]));
    expect(d.digest.length).toBeLessThanOrEqual(4000);
  });
  it("leaves coach labels out for members who do not appear to employers", () => {
    const d = buildDossier({ ...profile, visible_to_employers: false }, [], signals);
    expect(d.mindset).toEqual([]);
    expect(d.digest).not.toContain("How they approach work");
  });
  it("keeps the same version until something changes", () => {
    const a = buildDossier(profile, [], signals);
    expect(buildDossier({ ...profile }, [], [...signals]).version).toBe(a.version);
    expect(buildDossier({ ...profile, title: "Night Auditor" }, [], signals).version).not.toBe(a.version);
    expect(buildDossier(profile, [], [...signals, { signal: "wants_growth", mentions: 2 }]).version).not.toBe(a.version);
  });
  it("still describes an empty profile truthfully", () => {
    expect(fallbackSummary(buildDossier(null, [], []))).toBe("This candidate has not listed skills yet.");
  });
});

describe("employer context", () => {
  it("includes open roles and changes version when a role is added", () => {
    const org = { name: "Serious Smiles", industry: "Hospitality" };
    const none = employerContext(org, []);
    const one = employerContext(org, [{ title: "Front Desk Agent", category: "Hospitality", job_type: "full_time", skills_required: ["English"] }]);
    expect(none.digest).toContain("Open roles: none posted");
    expect(one.digest).toContain("- Front Desk Agent, Hospitality, full time (needs: English)");
    expect(one.version).not.toBe(none.version);
  });
});
