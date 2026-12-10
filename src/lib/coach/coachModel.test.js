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
  it("keeps bounded multi-step plans with approved LANSA actions only", () => {
    const r = sanitizeReply({
      message: "Here is your plan", quick_replies: [], topic: "career_change", signals: [],
      blocks: [{ type: "plan", title: "Move into customer success", body: "Use your current experience first.", steps: [
        { title: "Sharpen the profile", body: "Show communication evidence.", action: "edit_profile" },
        { title: "Build the resume", body: "Carry the same evidence across.", action: "open_resume" },
        { title: "Unsafe destination", body: "This action must be removed.", action: "delete_account" },
        { title: "Practice", body: "Prepare examples.", action: "open_resources" },
        { title: "Apply", body: "Choose suitable openings.", action: "browse_jobs" },
      ] }],
    });
    expect(r?.blocks[0].type).toBe("plan");
    expect(r?.blocks[0].steps).toHaveLength(4);
    expect(r?.blocks[0].steps[2].action).toBeNull();
    expect(r?.blocks[0].steps[3].action).toBe("open_resources");
    expect(r?.blocks[0].steps.map((step) => step.title)).not.toContain("Apply");
  });
  it("does not clip complete plan guidance at the old 240-character boundary", () => {
    const completeSentence = `Choose one real example and explain what happened, what you did next, and how you knew the customer received the help they needed. Keep the details private, check that every claim is accurate, and then use the same evidence in your profile and resume so employers see one clear story. This gives you a practical starting point without inventing experience or requiring a new qualification before you can begin. You decide when it is ready.`;
    expect(completeSentence.length).toBeGreaterThan(240);
    const r = sanitizeReply({ message: "Plan", quick_replies: [], topic: "goal", signals: [], blocks: [
      { type: "plan", title: "A complete plan", body: "", steps: [
        { title: "First", body: completeSentence, action: "edit_profile" },
        { title: "Second", body: "Review the result.", action: null },
      ] },
    ] });
    expect(r?.blocks[0].steps[0].body).toBe(completeSentence);
    expect(r?.blocks[0].steps[0].body.endsWith("ready.")).toBe(true);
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

describe("practice answer card", () => {
  it("keeps the interview question, structure and draft, and never a button", async () => {
    const { sanitizeReply: clean } = await import("./coachModel");
    const reply = clean({ message: "Here you go", quick_replies: [], topic: "interview", signals: [], blocks: [{
      type: "answer", title: "Tell me about yourself", body: "They check clarity.", value: "Right now I design websites.", field: null, action: "browse_jobs",
      steps: [{ title: "Present", body: "What you do now.", action: "browse_jobs" }],
    }] });
    expect(reply.blocks).toEqual([{ type: "answer", title: "Tell me about yourself", body: "They check clarity.", value: "Right now I design websites.", steps: [{ title: "Present", body: "What you do now.", action: null }] }]);
  });

  it("drops a practice answer that has no draft", async () => {
    const { sanitizeReply: clean } = await import("./coachModel");
    expect(clean({ message: "x", blocks: [{ type: "answer", title: "Why us?", body: "", value: "", steps: [] }] }).blocks).toEqual([]);
  });
});
