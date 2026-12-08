import { describe, expect, it } from "vitest";
import { DAILY_REPLY_LIMIT, counterLabel, isApplied, profilePatch, repliesLeft, sanitizeReply, showCoachButtonOn } from "./coachModel";

describe("coach daily limit", () => {
  it("allows 15 replies a day and never goes below zero", () => {
    expect(DAILY_REPLY_LIMIT).toBe(15);
    expect(repliesLeft(0)).toBe(15);
    expect(repliesLeft(12)).toBe(3);
    expect(repliesLeft(20)).toBe(0);
    expect(counterLabel(3)).toBe("12 of 15 replies left today");
    expect(counterLabel(15)).toBe("No replies left today");
  });
});

describe("coach replies stay inside the catalog", () => {
  it("drops unknown cards, fields and actions", () => {
    const r = sanitizeReply({
      message: "Here you go", quick_replies: ["a", "b", "c", "d"], topic: "nonsense",
      blocks: [
        { type: "profile_field", title: "", body: "why", field: "headline", value: "Front Desk Agent", action: null },
        { type: "profile_field", title: "x", body: "", field: "email", value: "a@b.c", action: null },
        { type: "action", title: "Go", body: "", field: null, value: null, action: "delete_account" },
        { type: "action", title: "", body: "", field: null, value: null, action: "open_resume" },
        { type: "html", title: "x", body: "<script>", field: null, value: null, action: null },
      ],
    });
    expect(r?.blocks.map((b) => b.type)).toEqual(["profile_field", "action"]);
    expect(r?.quick_replies).toHaveLength(3);
    expect(r?.topic).toBe("other");
  });
  it("rejects a reply without text", () => {
    expect(sanitizeReply({ message: " ", blocks: [], quick_replies: [], topic: "other" })).toBeNull();
    expect(sanitizeReply("hello")).toBeNull();
  });
});

describe("saving a coach suggestion", () => {
  it("replaces text fields in their own profile place", () => {
    expect(profilePatch("headline", " Front Desk Agent ")).toEqual({ title: "Front Desk Agent" });
    expect(profilePatch("about", "I help guests.")).toEqual({ about_text: "I help guests." });
    expect(profilePatch("goal", "")).toBeNull();
  });
  it("adds only new skills and keeps existing ones", () => {
    expect(profilePatch("skills", "Canva, Guest relations, canva", ["Canva"])).toEqual({ skills: ["Canva", "Guest relations"] });
    expect(profilePatch("skills", "canva", ["Canva"])).toBeNull();
  });
  it("knows when a suggestion is already on the profile", () => {
    expect(isApplied("headline", "A", { title: "A" })).toBe(true);
    expect(isApplied("skills", "Canva, Excel", { skills: ["canva"] })).toBe(false);
    expect(isApplied("skills", "Canva", { skills: ["canva"] })).toBe(true);
  });
});

describe("coach button placement", () => {
  it("stays off exams, the resume editor, public profiles and chats", () => {
    expect(showCoachButtonOn("/profile")).toBe(true);
    expect(showCoachButtonOn("/dashboard")).toBe(true);
    expect(showCoachButtonOn("/certification/service")).toBe(false);
    expect(showCoachButtonOn("/profile/resume-editor")).toBe(false);
    expect(showCoachButtonOn("/profile/share/abc")).toBe(false);
    expect(showCoachButtonOn("/chat/1")).toBe(false);
  });
});
