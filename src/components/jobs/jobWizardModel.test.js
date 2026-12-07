import { describe, expect, it } from 'bun:test';
import { addEntry, emptyJobForm, firstIncompleteStep, fromDraft, payLabel, stepErrors, toDraft, WIZARD_STEPS } from "./jobWizardModel";

const full = () => emptyJobForm({
  targetUserTypes: ["job_seeker"], title: "Waiter", category: "Operations", jobType: "Full-time", location: "Willemstad",
  description: "Serve guests", skills: ["Service"],
});

describe("post a job steps", () => {
  it("needs at least one audience group", () => {
    expect(stepErrors("audience", emptyJobForm())).toHaveProperty("targetUserTypes");
    expect(stepErrors("audience", full())).toEqual({});
  });

  it("needs title, category, job type and location for the role", () => {
    expect(Object.keys(stepErrors("role", emptyJobForm())).sort()).toEqual(["category", "jobType", "location", "title"]);
    expect(stepErrors("role", full())).toEqual({});
  });

  it("keeps pay optional but rejects a minimum above the maximum", () => {
    expect(stepErrors("offer", full())).toEqual({});
    expect(stepErrors("offer", { ...full(), salaryMin: "3000", salaryMax: "2000" })).toHaveProperty("salary");
    expect(stepErrors("offer", { ...full(), salaryMin: "2000", salaryMax: "3000" })).toEqual({});
  });

  it("needs a description and one skill or requirement", () => {
    expect(Object.keys(stepErrors("details", emptyJobForm())).sort()).toEqual(["description", "skills"]);
    expect(stepErrors("details", { ...full(), skills: [], requirements: ["Speaks Papiamentu"] })).toEqual({});
  });

  it("finds the first step that still needs something", () => {
    expect(firstIncompleteStep(emptyJobForm())).toBe(0);
    expect(firstIncompleteStep({ ...full(), description: "" })).toBe(WIZARD_STEPS.findIndex((s) => s.id === "details"));
    expect(firstIncompleteStep(full())).toBe(-1);
  });

  it("defaults pay to XCG and words it without symbols", () => {
    expect(emptyJobForm().currency).toBe("XCG");
    expect(payLabel({ salaryMin: "1500", salaryMax: "2000", currency: "XCG" })).toBe("XCG 1,500 to 2,000");
    expect(payLabel({ salaryMin: "1500", salaryMax: "", currency: "XCG" })).toBe("From XCG 1,500");
    expect(payLabel({ salaryMin: "", salaryMax: "", currency: "XCG" })).toBeNull();
  });

  it("adds each entry once", () => {
    expect(addEntry(["Service"], " service ")).toEqual(["Service"]);
    expect(addEntry(["Service"], "Barista,")).toEqual(["Service", "Barista"]);
  });

  it("keeps a draft without the photo and never resumes past an unfinished step", () => {
    expect(toDraft(emptyJobForm(), 0)).toBeNull();
    const raw = toDraft({ ...full(), description: "", jobImage: {} }, 4);
    expect(raw).not.toContain("jobImage");
    const back = fromDraft(raw);
    expect(back.data.title).toBe("Waiter");
    expect(back.step).toBe(3);
    expect(fromDraft("not json")).toBeNull();
  });
});
