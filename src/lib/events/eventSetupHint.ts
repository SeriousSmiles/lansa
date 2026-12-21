/**
 * How an RSVP shapes the first account-setup card for someone who booked an event before setting up LANSA.
 * It only orders and pre-fills the choice; the person still picks their own route (looking for work,
 * hiring for their own company, joining a company already on LANSA, or mentoring).
 */
export type RsvpForSetup = { guest_role?: string | null; organization_name?: string | null; first_name?: string | null; last_name?: string | null } | null | undefined;
export type SetupHint = { initial: 'job_seeker' | null; employerHint: boolean; company: string; lead?: string };

export function setupHintFromRsvp(rsvp: RsvpForSetup, signupIntent?: 'job_seeker' | 'employer' | null): SetupHint {
  // A role picked on the sign-up screen is the newer, explicit answer.
  if (signupIntent === 'job_seeker') return { initial: 'job_seeker', employerHint: false, company: '' };
  const company = rsvp?.guest_role === 'company' ? (rsvp.organization_name || '').trim().slice(0, 100) : '';
  if (signupIntent === 'employer') return { initial: null, employerHint: true, company };
  if (rsvp?.guest_role === 'company') return { initial: null, employerHint: true, company, lead: 'You booked your event as an organization. Is your company already on LANSA, or are you setting it up?' };
  if (rsvp?.guest_role === 'student') return { initial: 'job_seeker', employerHint: false, company: '' };
  return { initial: null, employerHint: false, company: '' };
}

/** Company details a setup draft starts with: the RSVP's company name, never over something already typed. */
export function seedCompanyName(current: Record<string, string> | undefined, company: string): Record<string, string> | undefined {
  if (!company || current?.name?.trim()) return current;
  return { ...(current || {}), name: company };
}

/** Personal details already given on an RSVP or connection card, offered to account setup for the person to confirm or edit. */
export type SetupPrefill = { first: string; last: string; headline: string; photo: string };
export type CardForSetup = { headline?: string | null; photo_url?: string | null } | null | undefined;

export function setupPrefill(rsvp: RsvpForSetup, card: CardForSetup, isOwnPhoto: (url: string) => boolean = () => false): SetupPrefill {
  const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');
  const photo = typeof card?.photo_url === 'string' && isOwnPhoto(card.photo_url) ? card.photo_url : '';
  return { first: clean(rsvp?.first_name, 60), last: clean(rsvp?.last_name, 60), headline: clean(card?.headline, 80), photo };
}

/** Fill only what is still empty and report which fields came from the event, so the screen can say so. */
export function fillBlanks<T extends Record<string, any>>(current: T, offered: Partial<Record<keyof T, string>>): { value: T; filled: (keyof T)[] } {
  const value = { ...current }; const filled: (keyof T)[] = [];
  for (const k of Object.keys(offered) as (keyof T)[]) {
    const v = offered[k];
    if (!v || (typeof current[k] === 'string' ? current[k].trim() : current[k])) continue;
    (value as any)[k] = v; filled.push(k);
  }
  return { value, filled };
}
