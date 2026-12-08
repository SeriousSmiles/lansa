import { describe, expect, it } from "vitest";
import {
  conversationDirective,
  conversationState,
  forwardMoveReply,
  isRepeatedReply,
  recallForModel,
  replyNeedsCorrection,
} from "../../../supabase/functions/lansa-coach/conversation";

const firstQuestion = "Your headline ‘Creative Specialist’ is broad compared with your experience in web design, creative leadership and communication. Which direction should your headline emphasize?";
const secondQuestion = "Do you want to highlight strategic communication in your headline, your About section, or as the direction for your next role?";
const answer = (message, quick_replies = []) => ({ role: "assistant", content: message, blocks: [], quick_replies });
const member = (content) => ({ role: "user", content, blocks: [], quick_replies: [] });
const usefulReply = () => ({
  message: "Use strategic communication in your headline and pair it with your web design experience.",
  quick_replies: [],
  blocks: [{ type: "profile_field", title: "Headline", body: "This uses your chosen direction.", field: "headline", value: "Creative Specialist | Strategic Communication & Web Design" }],
  topic: "headline",
  signals: [],
});

describe("coach conversation moves forward after an answer", () => {
  it("treats Strategic communication as the answer to the preceding question", () => {
    const history = [member("Sharpen my headline"), answer(firstQuestion, ["Strategic communication"])];
    expect(conversationState(history)).toEqual({ clarificationTurns: 1, answeringQuestion: true, mustAdvance: false });
    expect(conversationDirective(history)).toContain("latest message answers your previous question");
    expect(recallForModel(firstQuestion, [], ["Strategic communication", "Web design and development"]))
      .toContain("Strategic communication | Web design and development");
  });

  it("requires a concrete next step after Strategic communication and My headline", () => {
    const history = [
      member("Sharpen my headline"),
      answer(firstQuestion, ["Strategic communication"]),
      member("Strategic communication"),
      answer(secondQuestion, ["My headline", "My About me", "My career goal"]),
    ];
    expect(conversationState(history).mustAdvance).toBe(true);
    expect(conversationDirective(history)).toContain("MUST NOT ask a question");
    expect(replyNeedsCorrection(usefulReply(), history)).toBeNull();
    expect(replyNeedsCorrection({ ...usefulReply(), message: secondQuestion, blocks: [] }, history)).toBe("repeated");
    expect(replyNeedsCorrection({ ...usefulReply(), message: "Which new direction would you like?", blocks: [], quick_replies: ["Creative"] }, history)).toBe("clarification_limit");
    expect(replyNeedsCorrection({ ...usefulReply(), blocks: [] }, history)).toBe("missing_next_step");
  });
});

describe("coach repetition guard", () => {
  it("rejects an exact restart of the first headline question", () => {
    expect(isRepeatedReply(firstQuestion, [answer(firstQuestion)])).toBe(true);
  });

  it("rejects a near-identical question even when a name is added", () => {
    expect(isRepeatedReply(`John, ${firstQuestion}`, [answer(firstQuestion)])).toBe(true);
  });

  it("does not reject a concrete answer merely because it discusses the same headline", () => {
    expect(isRepeatedReply(usefulReply().message, [answer(firstQuestion)])).toBe(false);
  });

  it("keeps the ordered steps and approved actions when recalling a coach plan", () => {
    const recalled = recallForModel("Here is your plan", [{ type: "plan", title: "Move into customer success", body: "", steps: [
      { title: "Sharpen the profile", body: "Show evidence.", action: "edit_profile" },
      { title: "Build the resume", body: "Use the same evidence.", action: "open_resume" },
    ] }]);
    expect(recalled).toContain("1. Sharpen the profile (edit_profile)");
    expect(recalled).toContain("2. Build the resume (open_resume)");
  });

  it("falls forward to an action instead of asking another question", () => {
    const fallback = forwardMoveReply("headline");
    expect(fallback.message).not.toContain("?");
    expect(fallback.quick_replies).toEqual([]);
    expect(fallback.blocks).toEqual([expect.objectContaining({ type: "action", action: "edit_profile" })]);
  });
});
