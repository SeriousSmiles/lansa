import { describe, expect, it } from "vitest";
import { approvalCopy, externalLinkProblem, mentorNextStep, mentorTabFromParam, plainBio, usage, validateMentorName } from "./mentorModel";

describe("mentor rules", () => {
  it("opens the right section for old and new links", () => {
    expect(mentorTabFromParam(null)).toBe("home");
    expect(mentorTabFromParam("subscription")).toBe("plan");
    expect(mentorTabFromParam("overview")).toBe("home");
    expect(mentorTabFromParam("documents")).toBe("documents");
    expect(mentorTabFromParam("nonsense")).toBe("home");
  });
  it("counts the plan allowance", () => {
    expect(usage(1, 1)).toMatchObject({ label: "1 of 1", full: true, left: 0, share: 1 });
    expect(usage(1, 3)).toMatchObject({ label: "1 of 3", full: false, left: 2 });
    expect(usage(12, Infinity)).toMatchObject({ label: "12", full: false, left: Infinity });
  });
  it("requires a display name", () => {
    expect(validateMentorName(" ")).toBeTruthy();
    expect(validateMentorName("Ana")).toBeNull();
    expect(validateMentorName("x".repeat(61))).toBeTruthy();
  });
  it("turns old rich-text bios into plain text", () => {
    expect(plainBio("<p>I teach <strong>sales</strong> &amp; service</p><p>Since 2010</p>")).toBe("I teach sales & service\nSince 2010");
  });
  it("accepts only web links", () => {
    expect(externalLinkProblem("")).toBeNull();
    expect(externalLinkProblem("https://courses.example.com")).toBeNull();
    expect(externalLinkProblem("javascript:alert(1)")).toBeTruthy();
    expect(externalLinkProblem("courses")).toBeTruthy();
  });
  it("picks one next step in journey order", () => {
    const base = { hasBio: true, videos: 0, documents: 0, tier: "free" };
    expect(mentorNextStep({ ...base, status: "rejected" }).tab).toBe("profile");
    expect(mentorNextStep({ ...base, status: "pending", hasBio: false }).tab).toBe("profile");
    expect(mentorNextStep({ ...base, status: "pending" }).cta).toBeNull();
    expect(mentorNextStep({ ...base, status: "approved" }).tab).toBe("videos");
    expect(mentorNextStep({ ...base, status: "approved", videos: 1 }).tab).toBe("documents");
    expect(mentorNextStep({ ...base, status: "approved", videos: 1, documents: 1 }).tab).toBe("plan");
    expect(mentorNextStep({ ...base, status: "approved", videos: 1, documents: 1, tier: "pro" }).href).toBe("/content");
  });
  it("explains each review state", () => {
    expect(approvalCopy("pending").pill).toBe("In review");
    expect(approvalCopy("rejected", "Add a real name").body).toBe("Add a real name");
    expect(approvalCopy("approved").tone).toBe("lagoon");
  });
});
