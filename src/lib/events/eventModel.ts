// Shared rules for event campaigns. The database (event_validate_questions,
// register_for_event) enforces the same limits; keep both in sync.
export type GuestRole = 'student' | 'company';
export type QuestionType = 'short_text' | 'long_text' | 'single_choice' | 'multi_choice' | 'yes_no';
export type EventQuestion = { id: string; label: string; type: QuestionType; required?: boolean; options?: string[] };
export type AnswerValue = string | string[] | boolean;
export type Answers = Record<string, AnswerValue>;
export type VisualKey = 'willemstad' | 'desk' | 'community' | 'plain';
export type Accent = 'orange' | 'blue' | 'navy';

export type EventCampaign = {
  id: string; organization_id: string; slug: string; title: string; welcome: string | null;
  visual_key: VisualKey; accent: Accent; student_questions: EventQuestion[]; company_questions: EventQuestion[];
  is_published: boolean; venue?: string | null; event_date?: string | null; start_time?: string | null; time_note?: string | null; starts_at?: string | null; ends_at?: string | null; timezone?: string; cover_url?: string | null; registration_open?: boolean; listing_status: 'unlisted' | 'listed';
};

export const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: 'short_text', label: 'Short answer' },
  { value: 'long_text', label: 'Long answer' },
  { value: 'single_choice', label: 'Pick one' },
  { value: 'multi_choice', label: 'Pick several' },
  { value: 'yes_no', label: 'Yes / No' },
];
export const MAX_QUESTIONS = 12;
export const TEXT_LIMIT: Record<string, number> = { short_text: 200, long_text: 1000 };

export function validateQuestions(qs: EventQuestion[]): string | null {
  if (!Array.isArray(qs)) return 'Questions must be a list';
  if (qs.length > MAX_QUESTIONS) return `At most ${MAX_QUESTIONS} questions per set`;
  const seen = new Set<string>();
  for (const q of qs) {
    if (!/^[a-z0-9_-]{1,40}$/.test(q.id || '')) return 'A question has an invalid id';
    if (seen.has(q.id)) return 'Two questions share the same id';
    seen.add(q.id);
    const len = (q.label || '').trim().length;
    if (len < 1 || len > 200) return 'Every question needs a label (up to 200 characters)';
    if (!QUESTION_TYPES.some((t) => t.value === q.type)) return 'A question has an unknown type';
    if (q.type === 'single_choice' || q.type === 'multi_choice') {
      const opts = (q.options || []).map((o) => o.trim()).filter(Boolean);
      if (opts.length < 2 || opts.length > 10) return `"${q.label}" needs 2 to 10 options`;
    }
  }
  return null;
}

const isEmpty = (v: unknown) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);

/** Returns the first problem with the answers, or null. Unknown answer keys are dropped by cleanAnswers. */
export function validateAnswers(qs: EventQuestion[], answers: Answers): string | null {
  for (const q of qs) {
    const v = answers[q.id];
    if (isEmpty(v)) { if (q.required) return `Please answer: ${q.label}`; continue; }
    if (q.type === 'short_text' || q.type === 'long_text') {
      if (typeof v !== 'string' || v.length > TEXT_LIMIT[q.type]) return `Answer is too long: ${q.label}`;
    } else if (q.type === 'yes_no') { if (typeof v !== 'boolean') return `Please answer: ${q.label}`; }
    else if (q.type === 'single_choice') { if (typeof v !== 'string' || !q.options?.includes(v)) return `Pick an option: ${q.label}`; }
    else if (q.type === 'multi_choice') { if (!Array.isArray(v) || v.some((x) => !q.options?.includes(x))) return `Pick from the options: ${q.label}`; }
  }
  return null;
}

export function cleanAnswers(qs: EventQuestion[], answers: Answers): Answers {
  const out: Answers = {};
  for (const q of qs) if (!isEmpty(answers[q.id])) out[q.id] = answers[q.id];
  return out;
}

export function questionsFor(c: Pick<EventCampaign, 'student_questions' | 'company_questions'>, role: GuestRole) {
  return (role === 'student' ? c.student_questions : c.company_questions) || [];
}

export function newQuestionId(existing: EventQuestion[]) {
  let n = existing.length + 1;
  while (existing.some((q) => q.id === `q${n}`)) n++;
  return `q${n}`;
}

/** Guest draft: everything except credentials. Never holds a password. */
export type EventDraft = { slug: string; first: string; last: string; role: GuestRole | null; org: string; answers: Answers; step: string; ready?: boolean; owner?: string };
export const draftKey = (slug: string) => `lansa.event.${slug}`;
export function sanitizeDraft(d: any, slug: string): EventDraft | null {
  if (!d || typeof d !== 'object' || d.slug !== slug) return null;
  return {
    slug, first: String(d.first || '').slice(0, 60), last: String(d.last || '').slice(0, 60),
    role: d.role === 'student' || d.role === 'company' ? d.role : null,
    org: String(d.org || '').slice(0, 120), answers: d.answers && typeof d.answers === 'object' ? d.answers : {},
    step: typeof d.step === 'string' ? d.step : 'start', ready: !!d.ready,
    owner: typeof d.owner === 'string' ? d.owner.slice(0, 254).toLowerCase() : undefined,
  };
}

/** Steps a guest walks through; the questions step is skipped when the set is empty. */
export function guestSteps(role: GuestRole | null, questionCount: number, signedIn: boolean): string[] {
  const s = ['start'];
  if (role === 'company') s.push('org');
  if (questionCount > 0) s.push('questions');
  if (!signedIn) s.push('account');
  return s;
}

export const normalizePassCode = (raw: string) => raw.toUpperCase().replace(/[^A-Z0-9]/g, '');

export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;
export const isSafeSlug = (v: unknown): v is string => typeof v === 'string' && SLUG_RE.test(v);

/** Auth-entry paths where a pending event intent should take over from generic onboarding. */
const RESUME_PATHS = new Set(['/', '/auth', '/auth/callback', '/login', '/signup', '/onboarding', '/dashboard', '/employer-dashboard']);

/**
 * Internal-only return path for a confirmed user with a pending event intent (from their own auth metadata).
 * Returns null for everyone else so standard routing is untouched.
 */
export function resolveEventReturn(o: { pathname: string; confirmed: boolean; intent: unknown }): string | null {
  if (!o.confirmed || !o.intent || typeof o.intent !== 'object') return null;
  const slug = (o.intent as any).slug;
  if (!isSafeSlug(slug)) return null;
  if (!RESUME_PATHS.has(o.pathname.replace(/\/+$/, '') || '/')) return null;
  return `/e/${slug}`;
}

/** A locally saved draft belongs to whoever typed it; never hand it to a different signed-in account. */
export function draftUsableBy(d: { owner?: string } | null, email: string | null | undefined): boolean {
  if (!d) return false;
  if (!d.owner) return !email; // anonymous draft: only usable while signed out
  return !!email && d.owner === email.toLowerCase();
}
