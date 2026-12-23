/**
 * Pure rules for the role-aware onboarding carousel.
 * No React or Supabase here so the rules stay unit-testable.
 */

export type OnboardingIntent = 'job_seeker' | 'create_org' | 'join_org' | 'mentor';
export type SignupIntent = 'job_seeker' | 'employer';

export const FLOW_VERSION = 2;

export const SEEKER_STEPS = ['intro', 'stage', 'identity', 'goal', 'skills', 'background', 'visibility', 'done'] as const;
export const CREATE_STEPS = ['intro', 'name', 'industry', 'location', 'about', 'review', 'logo', 'announce', 'done'] as const;
export const JOIN_STEPS = ['intro', 'search', 'confirm', 'done'] as const;
export const MENTOR_STEPS = ['intro', 'identity', 'about', 'plan'] as const;

export type SeekerStep = typeof SEEKER_STEPS[number];
export type CreateStep = typeof CREATE_STEPS[number];
export type JoinStep = typeof JOIN_STEPS[number];

export function stepsFor(intent: OnboardingIntent): readonly string[] {
  if (intent === 'job_seeker') return SEEKER_STEPS;
  if (intent === 'create_org') return CREATE_STEPS;
  if (intent === 'join_org') return JOIN_STEPS;
  return MENTOR_STEPS;
}

/** Steps a user can be sent back to after the server-side write is done. */
const LOCKED_AFTER: Record<string, string> = { create_org: 'review', join_org: 'confirm' };

/** Resolve where a resumed draft should open; unknown steps fall back to the first one. */
export function resumeStep(intent: OnboardingIntent, saved: string | undefined, opts: { orgCreated?: boolean; requestSent?: boolean } = {}): string {
  const steps = stepsFor(intent);
  if (intent === 'create_org' && opts.orgCreated) {
    // The company exists: only the logo, the optional announcement and the finish card remain.
    return saved === 'done' || saved === 'announce' ? saved : 'logo';
  }
  if (intent === 'join_org' && opts.requestSent) return 'done';
  if (!saved || !steps.includes(saved)) return steps[0];
  // A draft can never resume past the irreversible step without its result.
  const lock = LOCKED_AFTER[intent];
  if (lock && steps.indexOf(saved) > steps.indexOf(lock)) return lock;
  // Never resume on the completion card for seekers; the last real step re-confirms.
  if (saved === 'done') return steps[steps.length - 2] ?? steps[0];
  return saved;
}

/** "Step x of y" counts only the real setup cards, not the intro or completion. */
export function progressFor(intent: OnboardingIntent, step: string): { index: number; total: number } {
  const steps = stepsFor(intent).filter((s) => s !== 'intro' && s !== 'done');
  const i = steps.indexOf(step);
  return { index: i < 0 ? (step === 'done' ? steps.length : 0) : i + 1, total: steps.length };
}

/** Only informational cards may be changed with a sideways swipe. */
export function isSwipeable(step: string): boolean {
  return step === 'intro';
}

/**
 * Legacy seekers who saved a career path before the multi-step flow existed
 * were auto-completed. A version-2 draft that is still open must not be.
 */
export function shouldAutoCompleteLegacy(inputs: Record<string, unknown> | null | undefined, careerPath: unknown): boolean {
  if (!careerPath) return false;
  if (!inputs) return true;
  if (inputs.flow_version === FLOW_VERSION) return false;
  return inputs.user_intent === 'job_seeker';
}

const SENSITIVE = /pass|token|code|otp|secret/i;

/** Drafts are stored on the account; strip anything credential-like. */
export function sanitizeDraft<T extends Record<string, unknown>>(draft: T): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(draft)) {
    if (SENSITIVE.test(k)) continue;
    if (v && typeof v === 'object' && !Array.isArray(v)) out[k] = sanitizeDraft(v as Record<string, unknown>);
    else out[k] = v;
  }
  return out as Partial<T>;
}

export function mapSignupIntent(value: unknown): SignupIntent | null {
  return value === 'job_seeker' || value === 'employer' ? value : null;
}

// ─── Validation ───────────────────────────────────────────────────────────

export type Errors = Record<string, string>;

export function validateSeekerIdentity(v: { firstName: string; lastName: string; title: string }): Errors {
  const e: Errors = {};
  if (!v.firstName.trim()) e.firstName = 'Add your first name';
  if (!v.lastName.trim()) e.lastName = 'Add your last name';
  if (!v.title.trim()) e.title = 'Add a headline employers will read';
  else if (v.title.trim().length > 80) e.title = 'Keep your headline under 80 characters';
  return e;
}

export function validateSkills(skills: string[]): Errors {
  if (skills.length === 0) return { skills: 'Choose at least one skill' };
  if (skills.length > 15) return { skills: 'Choose up to 15 skills' };
  return {};
}

/** Saved CVs/background satisfy this step; only a new manual entry needs saving. */
export function seekerBackgroundAction(title: string, hasSavedBackground: boolean, cvAccepted: boolean): 'add' | 'continue' | 'blocked' {
  if (title.trim()) return 'add';
  return hasSavedBackground || cvAccepted ? 'continue' : 'blocked';
}

export function validateCompanyName(name: string): Errors {
  const n = name.trim();
  if (!n) return { name: 'Add your company name' };
  if (n.length < 2) return { name: 'Company name is too short' };
  if (n.length > 100) return { name: 'Company name is too long' };
  return {};
}

/** How company names are compared; create_organization_with_owner applies the same rule in the database. */
export function normalizeCompanyName(name: string): string {
  return (name || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

export type NameCheckState = 'empty' | 'taken' | 'similar' | 'free';

/** Is this company name free? An exact match is taken; near matches are shown but do not block. */
export function companyNameCheck<T extends { id: string; name: string }>(name: string, orgs: T[]): { state: NameCheckState; taken: T | null; similar: T[] } {
  const n = normalizeCompanyName(name);
  if (n.length < 2) return { state: 'empty', taken: null, similar: [] };
  const seen = new Set<string>();
  const unique = orgs.filter((o) => o && !seen.has(o.id) && !!seen.add(o.id));
  const taken = unique.find((o) => normalizeCompanyName(o.name) === n) || null;
  const similar = unique.filter((o) => o !== taken);
  return { state: taken ? 'taken' : similar.length ? 'similar' : 'free', taken, similar };
}

/** The name step continues only with a valid name whose check finished and found it not taken. A check that could not run does not block; the database refuses a taken name. */
export function canContinueWithName(name: string, check: { for: string; state: NameCheckState | 'unknown' } | null): boolean {
  if (Object.keys(validateCompanyName(name)).length) return false;
  return !!check && check.for === normalizeCompanyName(name) && check.state !== 'taken';
}

/** Escape a typed value for a case-insensitive database match. */
export const escapeLike = (s: string) => s.replace(/[\\%_]/g, '\\$&').replace(/[*,()]/g, ' ');

export function validateWebsite(url: string): Errors {
  if (!url.trim()) return {};
  try {
    const u = new URL(url.trim());
    if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error();
    return {};
  } catch {
    return { website: 'Use a full web address, like https://yourcompany.com' };
  }
}

export function addSkill(skills: string[], raw: string): string[] {
  const s = raw.trim().replace(/\s+/g, ' ').slice(0, 40);
  if (!s) return skills;
  if (skills.some((x) => x.toLowerCase() === s.toLowerCase())) return skills;
  if (skills.length >= 15) return skills;
  return [...skills, s];
}

/** Visibility copy shared by the onboarding toggles, mini card and finish line; mirrors SeekerProfilePreview. */
export function seekerVisibilitySummary(isPublic: boolean, visibleToEmployers: boolean): { badge: string; line: string } {
  if (!isPublic && !visibleToEmployers) return { badge: 'Only you', line: 'Only you can see your card for now. Turn on your share link or employer discovery from your profile when you’re ready.' };
  if (isPublic && !visibleToEmployers) return { badge: 'Share link on', line: 'People you send your share link to can view your profile. You won’t appear in employer discovery.' };
  if (!isPublic) return { badge: 'Employer discovery on', line: 'You’ve opted into employer discovery. You can appear there once your profile is LANSA certified and verified. Your share link is off.' };
  return { badge: 'Share link + discovery on', line: 'People with your share link can view your profile. You can appear in employer discovery once your profile is LANSA certified and verified.' };
}

export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export function validateProfilePhoto(file: { type: string; size: number }): string | null {
  if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) return 'Choose a JPG, PNG, WebP or GIF image.';
  if (file.size > PHOTO_MAX_BYTES) return 'That photo is over 5 MB. Choose a smaller one.';
  return null;
}
