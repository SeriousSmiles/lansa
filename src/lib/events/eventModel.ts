// Shared rules for event campaigns. The database (event_validate_questions,
// register_for_event) enforces the same limits; keep both in sync.
export type GuestRole = 'student' | 'company';
export type QuestionType = 'short_text' | 'long_text' | 'single_choice' | 'multi_choice' | 'yes_no';
export type EventQuestion = { id: string; label: string; type: QuestionType; required?: boolean; options?: string[] };
export type AnswerValue = string | string[] | boolean;
export type Answers = Record<string, AnswerValue>;
export type VisualKey = 'willemstad' | 'desk' | 'community' | 'plain';
export type Accent = 'orange' | 'blue' | 'navy';
export type RoleStyle = 'student_company' | 'individual_organization';
export type Sponsor = { name: string; logo_url?: string | null; url?: string | null; approved?: boolean };
/** Public lineup: only approved sponsors with an uploaded logo. */
export const publicSponsors = (s?: Sponsor[] | null) => (s || []).filter((x) => x?.name && x.logo_url && x.approved === true);

export type EventCampaign = {
  id: string; organization_id: string; slug: string; title: string; welcome: string | null;
  visual_key: VisualKey; accent: Accent; student_questions: EventQuestion[]; company_questions: EventQuestion[];
  is_published: boolean; venue?: string | null; event_date?: string | null; start_time?: string | null; time_note?: string | null; starts_at?: string | null; ends_at?: string | null; timezone?: string; cover_url?: string | null; brand_color?: string | null; registration_open?: boolean; listing_status: 'unlisted' | 'listed';
  role_style?: RoleStyle; host_mark?: string | null; program?: string | null; sponsors?: Sponsor[];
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

/** Labels the RSVP always collects itself; mirrors event_core_question_label in the database. */
const CORE_LABELS = new Set(['name','firstname','lastname','fullname','yourname','yourfirstname','yourlastname','surname','givenname',
  'email','emailaddress','youremail','youremailaddress','mail','password','yourpassword','confirmpassword',
  'role','yourrole','student','areyouastudent','imastudent','company','studentorcompany','areyouastudentorcompany','joiningas','howareyoujoining',
  'companyname','yourcompany','yourcompanyname','whichcompany','organization','organisation','organizationname','organisationname','yourorganization','yourorganisation','irepresentacompany','representativecompany']);
export const canonicalLabel = (l: string) => (l || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
export const isCoreQuestionLabel = (l: string) => CORE_LABELS.has(canonicalLabel(l));

/** core: also reject repeats of built-in RSVP fields and duplicate labels (checked for new/changed sets only). */
export function validateQuestions(qs: EventQuestion[], opts: { core?: boolean } = {}): string | null {
  if (!Array.isArray(qs)) return 'Questions must be a list';
  if (opts.core) {
    const labels = new Set<string>();
    for (const q of qs) {
      if (isCoreQuestionLabel(q.label)) return `"${q.label.trim()}" is already asked in every RSVP`;
      const k = canonicalLabel(q.label);
      if (labels.has(k)) return `"${q.label.trim()}" is asked twice`;
      labels.add(k);
    }
  }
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

/** Query roots holding one person's private event data; keys carry the user id and are dropped on account change. */
export const PRIVATE_EVENT_QUERY_ROOTS = ['connections', 'my-events', 'shared-card', 'event-reg', 'event-card', 'organizer-events', 'organizer-orgs', 'organizer-event', 'organizer-event-regs', 'event-report', 'seeker-home-stats', 'profile-completion', 'notification-history', 'event-journey', 'resource-progress', 'content-video-marks', 'coach-messages', 'coach-usage', 'coach-profile', 'admin-overview', 'admin-dataset'];

export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;
export const isSafeSlug = (v: unknown): v is string => typeof v === 'string' && SLUG_RE.test(v);

/** Auth-entry paths where a pending event intent should take over from generic onboarding. */
const RESUME_PATHS = new Set(['/', '/auth', '/auth/callback', '/login', '/signup', '/onboarding', '/dashboard', '/employer-dashboard']);

/**
 * Internal-only return path for a confirmed user with a pending event intent (from their own auth metadata).
 * Returns null for everyone else so standard routing is untouched.
 */
export function resolveEventReturn(o: { pathname: string; confirmed: boolean; intent: unknown; eventAppEntry?: boolean }): string | null {
  if (o.eventAppEntry) return null;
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

/** Event brand color (#RRGGBB) → HSL triplet for --ev-accent plus a readable foreground (WCAG contrast). */
export function brandTokens(hex?: string | null): { accent: string; onAccent: string } | null {
  if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return null;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  let h = 0; const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = Math.round(((h * 60) + 360) % 360);
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const navyL = 0.0262; // #191f71
  const vsWhite = 1.05 / (L + 0.05), vsNavy = (Math.max(L, navyL) + 0.05) / (Math.min(L, navyL) + 0.05);
  return { accent: `${h} ${Math.round(sat * 100)}% ${Math.round(l * 100)}%`, onAccent: vsWhite >= vsNavy ? '0 0% 100%' : '233 61% 27%' };
}

/** Hide "X presents" when the host name is the event title (accents and case ignored). */
export function showHostLine(host?: string | null, title?: string | null) {
  if (!host) return false;
  const n = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  return n(host) !== n(title || '');
}

/** Mirrors event_connection_metrics: a pair counts after check-in only if both were in before it was made and before a set end. */
export function connectedAfterCheckIn(c: { created_at: string }, a: string | null, b: string | null, endsAt?: string | null) {
  const t = Date.parse(c.created_at);
  return !!a && !!b && Date.parse(a) <= t && Date.parse(b) <= t && (!endsAt || t <= Date.parse(endsAt));
}

type RoleText = { choice: string; hint?: string; label: string; plural: string; headline: string; headlineEg: string };
/**
 * Guest-facing wording for the two stored roles ('student' | 'company'). Events invited beyond students
 * (alumni, faculty) use individual/organization so nobody is labelled a student they are not.
 */
const ROLE_TEXT: Record<RoleStyle, Record<GuestRole, RoleText>> = {
  student_company: {
    student: { choice: "I'm a student", label: 'Student', plural: 'Students', headline: 'What you study or do (optional)', headlineEg: 'e.g. Business student, UoC' },
    company: { choice: 'I represent a company', label: 'Company representative', plural: 'Company representatives', headline: 'Your role (optional)', headlineEg: 'e.g. HR Manager' },
  },
  individual_organization: {
    student: { choice: 'Individual', hint: 'Students, alumni and faculty', label: 'Guest', plural: 'Individuals', headline: 'What you study or do (optional)', headlineEg: 'e.g. Tourism student, alumna or lecturer' },
    company: { choice: 'Organization', hint: 'Representing a company or institution', label: 'Organization representative', plural: 'Organization representatives', headline: 'Your role (optional)', headlineEg: 'e.g. Front Office Manager' },
  },
};
export const roleText = (role: GuestRole, style?: string | null): RoleText =>
  ROLE_TEXT[style === 'individual_organization' ? 'individual_organization' : 'student_company'][role === 'company' ? 'company' : 'student'];
export const orgStepText = (style?: string | null) => style === 'individual_organization'
  ? { title: 'Which organization?', field: 'Organization name (optional)', hint: 'This only shows on your pass for the host. It does not create or link an organization account.' }
  : { title: 'Which company?', field: 'Company or organization name (optional)', hint: 'This only shows on your pass for the host. It does not create or link a company account.' };
