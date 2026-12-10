import type { CoachBlock, CoachReply, CoachTopic } from "./coachSpec.ts";

export interface CoachHistoryMessage {
  role: "user" | "assistant";
  content: string;
  blocks?: CoachBlock[] | null;
  quick_replies?: string[] | null;
}

/** A question with no concrete card is a clarifying turn, whether or not it offered tap-to-answer chips. */
export function isClarifyingTurn(message: Pick<CoachHistoryMessage, "content" | "blocks" | "quick_replies">): boolean {
  return (message.blocks ?? []).length === 0 && ((message.quick_replies ?? []).length > 0 || message.content.includes("?"));
}

export function conversationState(history: CoachHistoryMessage[]): { clarificationTurns: number; answeringQuestion: boolean; mustAdvance: boolean } {
  let clarificationTurns = 0;
  for (const message of history) {
    if (message.role !== "assistant") continue;
    clarificationTurns = isClarifyingTurn(message) ? clarificationTurns + 1 : 0;
  }
  const last = history[history.length - 1];
  return {
    clarificationTurns,
    answeringQuestion: !!last && last.role === "assistant" && isClarifyingTurn(last),
    mustAdvance: clarificationTurns >= 2,
  };
}

/** Server-derived state the model cannot talk its way around by treating a quick reply as a new broad request. */
export function conversationDirective(history: CoachHistoryMessage[]): string {
  const state = conversationState(history);
  const base = "Never restart the exchange or repeat an earlier reply. Treat a quick reply as the member's answer to the question immediately above it.";
  if (state.mustAdvance) {
    return `${base}\nThe coach has already asked ${state.clarificationTurns} clarifying questions in this exchange; the two-question limit is exhausted. The member's latest message answers the last question. Use every answer already given and provide a concrete next step now. This reply MUST NOT ask a question, MUST leave quick_replies empty, and MUST include at least one relevant block.`;
  }
  if (state.answeringQuestion) {
    return `${base}\nThe member's latest message answers your previous question. Use that answer directly. Do not ask the member to repeat it, and do not ask which earlier option they meant when their answer names one. Ask at most one more question only if a necessary fact is still missing.`;
  }
  return base;
}

/** Keep offered answers in the model's recall so a terse tap such as "My headline" retains its context. */
export function recallForModel(content: string, blocks: CoachBlock[] = [], quickReplies: string[] = []): string {
  const notes = (blocks ?? []).map((block) =>
    block.type === "profile_field" ? `[suggested ${block.field}: ${block.value}]`
      : block.type === "action" ? `[offered button: ${block.action}]`
        : block.type === "plan" ? `[plan: ${block.title}; ${block.steps.map((step, index) => `${index + 1}. ${step.title}${step.action ? ` (${step.action})` : ""}`).join(" | ")}]`
          : block.type === "answer" ? `[practice answer you drafted for the interview question "${block.title}": ${block.value}]`
            : `[tip: ${block.title}]`);
  if (quickReplies.length) notes.push(`[offered quick replies: ${quickReplies.join(" | ")}]`);
  return [content, ...notes].join("\n");
}

function normalized(value: string): string {
  return value.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function words(value: string): Set<string> {
  return new Set(normalized(value).split(" ").filter(Boolean));
}

/** Exact repetition is never useful; near-identical questions with only a name or a few words changed are repetition too. */
export function isRepeatedReply(content: string, history: CoachHistoryMessage[]): boolean {
  const draft = normalized(content);
  if (draft.length < 24) return false;
  for (const message of history) {
    if (message.role !== "assistant") continue;
    const earlier = normalized(message.content);
    if (!earlier || draft === earlier) return true;
    if (!content.includes("?") || !message.content.includes("?")) continue;
    const a = words(content);
    const b = words(message.content);
    if (a.size < 6 || b.size < 6) continue;
    let intersection = 0;
    for (const word of a) if (b.has(word)) intersection += 1;
    const dice = (2 * intersection) / (a.size + b.size);
    const containment = intersection / Math.min(a.size, b.size);
    if (dice >= 0.78 && containment >= 0.72) return true;
  }
  return false;
}

export type CoachCorrection = "self_focus" | "repeated" | "missing_practice_answer" | "clarification_limit" | "missing_next_step";

export function replyNeedsCorrection(reply: CoachReply, history: CoachHistoryMessage[], focus?: CoachFocus): CoachCorrection | null {
  // The member is never interviewing the coach: a reply about the coach is only valid when they asked about it.
  if (focus && focus.mode !== "about_coach" && isSelfFocusedReply(reply)) return "self_focus";
  if (isRepeatedReply(reply.message, history)) return "repeated";
  if (focus?.mode === "interview_practice" && focus.questionChosenNow && !reply.blocks.some((block) => block.type === "answer")) return "missing_practice_answer";
  if (!conversationState(history).mustAdvance) return null;
  if (isClarifyingTurn({ content: reply.message, blocks: reply.blocks, quick_replies: reply.quick_replies })) return "clarification_limit";
  if (reply.blocks.length === 0) return "missing_next_step";
  return null;
}

/** A bounded, non-repeating recovery if both model drafts violate the conversation rules. */
export function forwardMoveReply(topic: CoachTopic = "other", focus?: CoachFocus): CoachReply {
  if (focus?.mode === "interview_practice" && focus.question) return practiceAnswerFallback(focus.question);
  const action = topic === "resume" ? "open_resume"
    : topic === "certification" ? "take_certification"
      : topic === "job_search" ? "browse_jobs"
        : topic === "interview" ? "open_resources"
          : topic === "networking" ? "open_events"
            : "edit_profile";
  return {
    message: "Let’s move forward with what you already told me. Use that choice to make one concrete update; you decide what to save, and I can review the new wording afterward.",
    quick_replies: [],
    blocks: [{ type: "action", action, title: "Take the next step", body: "Use the answers you already gave rather than starting the same exchange again." }],
    topic,
    signals: [],
  };
}

/* ---------- Who is speaking to whom, and what the exchange is about ---------- */

const INTERVIEW_QUESTIONS = [
  /\b(tell|talk to) (me|us) (a (bit|little) )?about yoursel(f|ves)\b/, /\bintroduce yourself\b/, /\bdescribe yourself\b/,
  /\bwalk (me|us) through your (background|resume|cv|experience|career)\b/,
  /\bwhat (are|is|s) your (\w+ )?(strengths?|weakness(es)?)\b/,
  /\bwhy (should we hire you|do you want (this|the) (job|role|position)|do you want to work (here|for us|with us)|are you leaving|did you leave|are you a good fit)\b/,
  /\bwhy (us|this company|this role|this job)\b/,
  /\bwhere do you see yourself\b/, /\b(tell me about|describe) a time\b/, /\bwhat (are|is) your salary expectations?\b/,
  /\bdo you have (any )?questions for (us|me)\b/, /\bwhat motivates you\b/, /\bhow do you handle (pressure|stress|conflict|a difficult)\b/,
  /\bvertel (eens )?(iets |wat )?over (jezelf|uzelf)\b/, /\bkonta (mi|nos) (algu )?(di|tokante) bo mes\b/, /\bhablame de ti\b/, /\bcuentame (sobre|de) ti\b/,
];

/** A standard question an employer asks the candidate. The coach is never its subject. */
export function isInterviewQuestion(value: string): boolean {
  const flat = normalized(value);
  return INTERVIEW_QUESTIONS.some((pattern) => pattern.test(flat));
}

/** The member genuinely wants to know about the coach itself. */
export function asksAboutCoach(value: string): boolean {
  if (isInterviewQuestion(value)) return false;
  const flat = normalized(value);
  return /\b(who|what) are you\b|\bwhat (can|do|could) you (do|help)\b|\bhow (can|do|could) you help\b|\b(about )?your role\b|\bare you (an? )?(ai|bot|robot|human|real|person)\b|\bhow do you work\b|\babout (the )?(lansa )?coach\b/.test(flat);
}

/** A draft that introduces the coach or asks whether the member meant the coach, instead of coaching. */
export function isSelfFocusedReply(reply: Pick<CoachReply, "message" | "quick_replies">): boolean {
  const flat = normalized(reply.message);
  if (/^((hi|hello|hey|bon dia|hallo|hola)( \w+)? )?(\w+ )?i (m|am) (the |your |a |an )?(lansa )?(ai )?(career )?coach\b/.test(flat)) return true;
  if (/\b(asking|ask|mean|meant) (me )?about (my role|me|myself|the coach)\b|\b(more )?about (how i can help|what i (can )?do|my role)\b/.test(flat)) return true;
  return reply.quick_replies.some((quick) => /\byour role\b|\babout you\b|\bhow you (can )?help\b|\bwhat you (can )?do\b/.test(normalized(quick)));
}

export interface CoachFocus {
  mode: "interview_practice" | "about_coach" | "general";
  /** The interview question being practised, in the member's wording, when one is known. */
  question: string | null;
  /** True when the latest message itself is the interview question, so the reply must contain a practice answer. */
  questionChosenNow: boolean;
  /** True when the latest message is one of the options the coach offered in its previous reply. */
  tappedOption: boolean;
  /** The coach question the latest message answers. */
  answeredQuestion: string | null;
  /** What the member set out to do in this exchange, before any narrowing answers. */
  goal: string | null;
  /** The member's own recent messages in order, so the coach sees how they got here. */
  trail: string[];
}

const short = (value: string, max: number) => (value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value);

/** Server-derived reading of the exchange; the model follows it instead of re-interpreting a terse message from scratch. */
export function conversationFocus(history: CoachHistoryMessage[], latest: string): CoachFocus {
  const last = history[history.length - 1];
  const lastCoach = last?.role === "assistant" ? last : null;
  const tappedOption = !!lastCoach && (lastCoach.quick_replies ?? []).some((quick) => normalized(quick) === normalized(latest));
  const answering = !!lastCoach && isClarifyingTurn(lastCoach);

  // The goal is the last member message that opened a subject rather than answered a coach question.
  let goal: string | null = answering ? null : latest;
  for (let i = history.length - 1; i >= 0 && !goal; i -= 1) {
    const message = history[i];
    if (message.role !== "user") continue;
    const before = history[i - 1];
    if (!before || before.role !== "assistant" || !isClarifyingTurn(before)) goal = message.content;
  }
  if (!goal) goal = history.find((message) => message.role === "user")?.content ?? latest;

  const members = history.filter((message) => message.role === "user").map((message) => message.content);
  const trail = [...members.slice(-5), latest].map((value) => short(value.replace(/\s+/g, " ").trim(), 90));

  const chosenNow = isInterviewQuestion(latest);
  const recent = history.slice(-6);
  const interviewThread = /\binterview|sollicitatie|entrevista\b/i.test([goal, ...recent.map((message) => message.content)].join(" "));
  let question: string | null = chosenNow ? latest : null;
  if (!question && interviewThread) {
    for (let i = history.length - 1; i >= 0 && !question; i -= 1) {
      if (history[i].role === "user" && isInterviewQuestion(history[i].content)) question = history[i].content;
    }
  }
  const mode: CoachFocus["mode"] = chosenNow || (interviewThread && !asksAboutCoach(latest)) ? "interview_practice"
    : asksAboutCoach(latest) ? "about_coach" : "general";
  return {
    mode, question: question ? short(question.trim(), 160) : null, questionChosenNow: chosenNow, tappedOption,
    answeredQuestion: answering && lastCoach ? short(lastCoach.content.replace(/\s+/g, " ").trim(), 220) : null,
    goal: goal ? short(goal.replace(/\s+/g, " ").trim(), 160) : null, trail,
  };
}

/** Turns the reading above and the remaining daily budget into mandatory lines for this one reply. */
export function focusDirective(focus: CoachFocus, repliesLeftAfterThis: number): string {
  const lines: string[] = [];
  if (focus.goal) lines.push(`What the member set out to do in this exchange: "${focus.goal}". Every later message narrows that goal; stay inside it unless they clearly change subject.`);
  if (focus.trail.length > 1) lines.push(`The member's messages so far, oldest first: ${focus.trail.map((value, index) => `${index + 1}) "${value}"`).join(" ")}`);
  if (focus.tappedOption && focus.answeredQuestion) {
    lines.push(`The member's latest message is an option YOU offered. It is their answer to your question "${focus.answeredQuestion}", not a message addressed to you and not a new request.`);
  }
  if (focus.mode === "interview_practice" && focus.questionChosenNow) {
    lines.push(`INTERVIEW PRACTICE. The member chose to practise the interview question "${focus.question}". An employer asks THEM this question; it is not about you. Do not introduce or describe yourself and do not ask what they meant. Coach them now: this reply MUST include one "answer" block built from their profile, name in "message" what the interviewer is really checking, and invite them to write their own version for feedback.`);
  } else if (focus.mode === "interview_practice") {
    lines.push(`INTERVIEW PRACTICE is the current subject${focus.question ? ` (question being practised: "${focus.question}")` : ""}. If the latest message is the member's own attempt at an answer, give feedback on it: what works, the one thing to fix first, and an improved version in an "answer" block that keeps their facts. If it asks for a change (shorter, another language, more confident), return the changed answer in an "answer" block. Never answer an interview question about yourself. If the latest message clearly starts a different subject, follow the member there instead.`);
  } else if (focus.mode === "about_coach") {
    lines.push("The member is asking about you. Answer in one or two sentences what you can do for them, then offer two or three concrete things to start on as quick_replies. Do not ask whether they meant you.");
  }
  if (repliesLeftAfterThis <= 0) {
    lines.push("This is the member's LAST reply for today. Ask nothing. Give the most complete help you can and end with one clear thing to do in LANSA before tomorrow.");
  } else if (repliesLeftAfterThis <= 3) {
    lines.push(`Only ${repliesLeftAfterThis} ${repliesLeftAfterThis === 1 ? "reply remains" : "replies remain"} today after this one. Do not spend this reply on a clarifying question; make a sensible assumption, state it in a few words, and deliver.`);
  } else {
    lines.push(`${repliesLeftAfterThis} replies remain today after this one. Each reply must move the member's goal forward on its own.`);
  }
  return lines.join("\n");
}

/** A fixed, honest practice card for when the model twice fails to coach the chosen interview question. */
export function practiceAnswerFallback(question: string): CoachReply {
  const opener = /about yoursel|introduce yourself|describe yourself|walk (me|us) through|over (jezelf|uzelf)|bo mes|de ti/.test(normalized(question));
  const steps = opener
    ? [
      { title: "Present", body: "Say what you do now and what you are good at, in one sentence.", action: null },
      { title: "Past", body: "Give one or two experiences that prove it, with a concrete result.", action: null },
      { title: "Future", body: "Say why this role is the right next step for you.", action: null },
    ]
    : [
      { title: "Point", body: "Answer the question directly in one sentence.", action: null },
      { title: "Proof", body: "Give one real example: the situation, what you did and what changed.", action: null },
      { title: "Link", body: "Connect it to what this employer needs.", action: null },
    ];
  const value = opener
    ? "Right now I [what you do and your strongest skill]. Before that I [one or two experiences and a result you are proud of]. I am looking for [the kind of role] because [why it fits you and how you can help this employer]."
    : "[Your direct answer in one sentence]. For example, at [where] I [what you did], which led to [what changed]. That is why I believe I can [how it helps this employer].";
  return {
    message: "Here is the structure to build your answer on. Fill in the brackets with your own facts, say it out loud once, then send me your version and I will sharpen it.",
    quick_replies: [],
    blocks: [{ type: "answer", title: short(question, 80), body: "Aim for 45 to 60 seconds when spoken.", value, steps }],
    topic: "interview",
    signals: [],
  };
}
