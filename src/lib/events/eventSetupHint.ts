/**
 * How an RSVP shapes the first account-setup card for someone who booked an event before setting up LANSA.
 * It only orders and pre-fills the choice; the person still picks their own route (looking for work,
 * hiring for their own company, joining a company already on LANSA, or mentoring).
 */
export type RsvpForSetup = { guest_role?: string | null; organization_name?: string | null } | null | undefined;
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
