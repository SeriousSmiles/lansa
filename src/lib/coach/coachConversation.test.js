import { describe, expect, it } from "vitest";
import {
  asksAboutCoach,
  conversationDirective,
  conversationFocus,
  conversationState,
  focusDirective,
  isInterviewQuestion,
  isSelfFocusedReply,
  practiceAnswerFallback,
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

describe("the member is the candidate, never the coach", () => {
  const askWhich = "John, which interview question would you like to practice? Pick one below, or paste the question and the answer you’d give out loud.";
  const selfIntro = {
    message: "I’m the LANSA career coach. I help you explain your work to employers in Curaçao, on your profile and in interviews.\n\nWere you asking about my role, or would you like to practice your own answer to “Tell me about yourself”?",
    quick_replies: ["About your role", "Practice my interview answer"], blocks: [], topic: "interview", signals: [],
  };
  const practice = {
    message: "The interviewer is checking whether you can sum yourself up clearly. Try your own version next.",
    quick_replies: [], topic: "interview", signals: [],
    blocks: [{ type: "answer", title: "Tell me about yourself", body: "", value: "Right now I turn technical proposals into clear presentations.", steps: [] }],
  };
  const history = [
    member("Help me prepare for an interview"),
    answer(askWhich, ["Tell me about yourself.", "Why should we hire you?"]),
  ];

  it("reads Tell me about yourself as an interview question for the member, not a question to the coach", () => {
    expect(isInterviewQuestion("Tell me about yourself.")).toBe(true);
    expect(asksAboutCoach("Tell me about yourself.")).toBe(false);
    expect(asksAboutCoach("Who are you and what can you do?")).toBe(true);
  });

  it("keeps the interview context when the member taps the option the coach offered", () => {
    const focus = conversationFocus(history, "Tell me about yourself.");
    expect(focus).toMatchObject({ mode: "interview_practice", questionChosenNow: true, tappedOption: true, goal: "Help me prepare for an interview" });
    const directive = focusDirective(focus, 9);
    expect(directive).toContain("an option YOU offered");
    expect(directive).toContain('MUST include one "answer" block');
  });

  it("rejects a self-introduction and accepts a practice answer", () => {
    const focus = conversationFocus(history, "Tell me about yourself.");
    expect(isSelfFocusedReply(selfIntro)).toBe(true);
    expect(replyNeedsCorrection(selfIntro, history, focus)).toBe("self_focus");
    expect(replyNeedsCorrection({ ...practice, blocks: [] }, history, focus)).toBe("missing_practice_answer");
    expect(replyNeedsCorrection(practice, history, focus)).toBeNull();
  });

  it("lets the coach describe itself only when the member asks about it", () => {
    const focus = conversationFocus([], "Who are you?");
    expect(focus.mode).toBe("about_coach");
    expect(replyNeedsCorrection({ ...selfIntro, quick_replies: [] }, [], focus)).toBeNull();
  });

  it("treats the member's own attempt as part of the interview practice", () => {
    const after = [...history, member("Tell me about yourself."), { role: "assistant", content: practice.message, blocks: practice.blocks, quick_replies: [] }];
    const focus = conversationFocus(after, "I am a creative specialist who builds websites and I want to grow into communication.");
    expect(focus).toMatchObject({ mode: "interview_practice", questionChosenNow: false, question: "Tell me about yourself." });
    expect(recallForModel(practice.message, practice.blocks)).toContain("Right now I turn technical proposals");
  });

  it("stops spending replies on questions when the day's allowance is nearly used", () => {
    const focus = conversationFocus([], "Sharpen my headline");
    expect(focusDirective(focus, 2)).toContain("Do not spend this reply on a clarifying question");
    expect(focusDirective(focus, 0)).toContain("LAST reply for today");
  });

  it("falls back to a fill-in practice card rather than a self-introduction", () => {
    const fallback = forwardMoveReply("interview", conversationFocus(history, "Tell me about yourself."));
    expect(fallback).toEqual(practiceAnswerFallback("Tell me about yourself."));
    expect(fallback.blocks[0]).toMatchObject({ type: "answer", steps: [{ title: "Present" }, { title: "Past" }, { title: "Future" }] });
    expect(isSelfFocusedReply(fallback)).toBe(false);
  });
});
