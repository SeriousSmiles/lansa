/**
 * The LANSA coach contract, shared by the coach function and the app (its only import is the shared label list, so both can load it).
 * It fixes what a reply may contain: text, quick answers, and at most a few cards from a closed catalog.
 */
import { COACH_SIGNALS, MAX_SIGNALS_PER_REPLY, type CoachSignal } from "../_shared/mindSignals.ts";

export const DAILY_REPLY_LIMIT = 15;
export const MAX_MEMBER_MESSAGE = 600;
export const MAX_BLOCKS = 3;
export const MAX_PLAN_STEPS = 4;
export const MAX_QUICK_REPLIES = 3;
/** A spoken interview answer of about 45 to 60 seconds. */
export const MAX_PRACTICE_ANSWER = 750;

/** Profile places the coach may suggest text for; the member always confirms before anything is saved. */
export const COACH_FIELDS = {
  headline: { label: "Headline", column: "title", max: 80, multiline: false },
  about: { label: "About me", column: "about_text", max: 900, multiline: true },
  goal: { label: "Professional goal", column: "professional_goal", max: 300, multiline: true },
  skills: { label: "Skills to add", column: "skills", max: 200, multiline: false },
} as const;
export type CoachField = keyof typeof COACH_FIELDS;

/** In-app actions the coach may offer as a button. */
export const COACH_ACTIONS = {
  share_qr_card: { label: "Get my QR share card", hint: "share the profile in person or online with a QR card" },
  open_resume: { label: "Open my resume", hint: "build, preview or download the resume as a PDF" },
  take_certification: { label: "Go to Certification", hint: "earn a LANSA certification badge, which makes the member visible to employers" },
  browse_jobs: { label: "Browse jobs", hint: "look at open jobs on LANSA" },
  open_resources: { label: "Open Resources", hint: "short guides and practice for interviews, first days and customer service" },
  edit_profile: { label: "Edit my profile", hint: "add experience, education, languages or a photo" },
  open_events: { label: "See events", hint: "find local events to meet employers and peers" },
} as const;
export type CoachAction = keyof typeof COACH_ACTIONS;

export const COACH_TOPICS = [
  "headline", "about", "skills", "experience", "goal", "resume", "certification", "job_search",
  "interview", "confidence", "networking", "career_change", "first_job", "workplace", "other",
] as const;
export type CoachTopic = (typeof COACH_TOPICS)[number];

export { COACH_SIGNALS, MAX_SIGNALS_PER_REPLY, SIGNAL_CONFIRM_AT, type CoachSignal } from "../_shared/mindSignals.ts";

export interface CoachPlanStep { title: string; body: string; action: CoachAction | null }
export type CoachBlock =
  | { type: "profile_field"; title: string; body: string; field: CoachField; value: string }
  | { type: "action"; title: string; body: string; action: CoachAction }
  | { type: "tip"; title: string; body: string }
  | { type: "plan"; title: string; body: string; steps: CoachPlanStep[] }
  /** A practice answer the member says out loud: title is the interview question, steps are the structure, value is the draft. */
  | { type: "answer"; title: string; body: string; value: string; steps: CoachPlanStep[] };

export interface CoachReply { message: string; quick_replies: string[]; blocks: CoachBlock[]; topic: CoachTopic; signals: CoachSignal[] }

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Skills arrive as one comma-separated line; returns clean, de-duplicated names. */
export function parseSkills(value: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of value.split(/[,;\n]/)) {
    const s = raw.trim().replace(/\s+/g, " ").slice(0, 40);
    const key = s.toLowerCase();
    if (s && !seen.has(key)) { seen.add(key); out.push(s); }
  }
  return out.slice(0, 8);
}

/** Keeps only what the catalog allows, so a reply can never render or trigger anything else. */
export function sanitizeReply(raw: unknown): CoachReply | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const message = text(r.message, 1800);
  if (!message) return null;
  const quick = Array.isArray(r.quick_replies)
    ? r.quick_replies.map((q) => text(q, 60)).filter(Boolean).slice(0, MAX_QUICK_REPLIES) : [];
  const blocks: CoachBlock[] = [];
  for (const b of Array.isArray(r.blocks) ? r.blocks : []) {
    if (blocks.length >= MAX_BLOCKS || !b || typeof b !== "object") continue;
    const o = b as Record<string, unknown>;
    const title = text(o.title, 80);
    const body = text(o.body, 400);
    if (o.type === "profile_field" && typeof o.field === "string" && o.field in COACH_FIELDS) {
      const field = o.field as CoachField;
      const value = text(o.value, COACH_FIELDS[field].max);
      if (value) blocks.push({ type: "profile_field", title: title || COACH_FIELDS[field].label, body, field, value });
    } else if (o.type === "action" && typeof o.action === "string" && o.action in COACH_ACTIONS) {
      const action = o.action as CoachAction;
      blocks.push({ type: "action", title: title || COACH_ACTIONS[action].label, body, action });
    } else if (o.type === "tip" && title && body) {
      blocks.push({ type: "tip", title, body });
    } else if (o.type === "plan" && title) {
      const steps: CoachPlanStep[] = [];
      for (const rawStep of Array.isArray(o.steps) ? o.steps : []) {
        if (steps.length >= MAX_PLAN_STEPS || !rawStep || typeof rawStep !== "object") continue;
        const step = rawStep as Record<string, unknown>;
        const stepTitle = text(step.title, 70);
        const stepBody = text(step.body, 500);
        if (!stepTitle || !stepBody) continue;
        const action = typeof step.action === "string" && step.action in COACH_ACTIONS ? step.action as CoachAction : null;
        steps.push({ title: stepTitle, body: stepBody, action });
      }
      if (steps.length >= 2) blocks.push({ type: "plan", title, body, steps });
    } else if (o.type === "answer" && title) {
      const value = text(o.value, MAX_PRACTICE_ANSWER);
      const steps: CoachPlanStep[] = [];
      for (const rawStep of Array.isArray(o.steps) ? o.steps : []) {
        if (steps.length >= MAX_PLAN_STEPS || !rawStep || typeof rawStep !== "object") continue;
        const step = rawStep as Record<string, unknown>;
        const stepTitle = text(step.title, 70);
        const stepBody = text(step.body, 300);
        // A practice answer never carries buttons; its structure is read, not tapped.
        if (stepTitle && stepBody) steps.push({ title: stepTitle, body: stepBody, action: null });
      }
      if (value) blocks.push({ type: "answer", title, body, value, steps });
    }
  }
  const topic = (COACH_TOPICS as readonly string[]).includes(r.topic as string) ? (r.topic as CoachTopic) : "other";
  const signals = [...new Set(Array.isArray(r.signals) ? r.signals : [])]
    .filter((x): x is CoachSignal => typeof x === "string" && x in COACH_SIGNALS).slice(0, MAX_SIGNALS_PER_REPLY);
  return { message, quick_replies: quick, blocks, topic, signals };
}

export const repliesLeft = (used: number) => Math.max(0, DAILY_REPLY_LIMIT - Math.max(0, used || 0));

/** Strict output shape for the model: every property required, nothing extra. */
export const COACH_REPLY_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["message", "quick_replies", "blocks", "topic", "signals"],
  properties: {
    message: { type: "string" },
    quick_replies: { type: "array", items: { type: "string" } },
    blocks: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["type", "title", "body", "field", "value", "action", "steps"],
        properties: {
          type: { type: "string", enum: ["profile_field", "action", "tip", "plan", "answer"] },
          title: { type: "string" },
          body: { type: "string" },
          field: { type: ["string", "null"], enum: [...Object.keys(COACH_FIELDS), null] },
          value: { type: ["string", "null"] },
          action: { type: ["string", "null"], enum: [...Object.keys(COACH_ACTIONS), null] },
          steps: {
            type: ["array", "null"],
            items: {
              type: "object",
              additionalProperties: false,
              required: ["title", "body", "action"],
              properties: {
                title: { type: "string" },
                body: { type: "string" },
                action: { type: ["string", "null"], enum: [...Object.keys(COACH_ACTIONS), null] },
              },
            },
          },
        },
      },
    },
    topic: { type: "string", enum: [...COACH_TOPICS] },
    signals: { type: "array", items: { type: "string", enum: Object.keys(COACH_SIGNALS) } },
  },
} as const;
