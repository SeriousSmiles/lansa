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

export function replyNeedsCorrection(reply: CoachReply, history: CoachHistoryMessage[]): "repeated" | "clarification_limit" | "missing_next_step" | null {
  if (isRepeatedReply(reply.message, history)) return "repeated";
  if (!conversationState(history).mustAdvance) return null;
  if (isClarifyingTurn({ content: reply.message, blocks: reply.blocks, quick_replies: reply.quick_replies })) return "clarification_limit";
  if (reply.blocks.length === 0) return "missing_next_step";
  return null;
}

/** A bounded, non-repeating recovery if both model drafts violate the conversation rules. */
export function forwardMoveReply(topic: CoachTopic = "other"): CoachReply {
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
