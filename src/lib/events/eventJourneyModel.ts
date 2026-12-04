import { PROFILE_QR_DESTINATION } from '@/utils/profileQr';
/**
 * Post-event guided journey (Let's Link pilot). Single owner of the event "next step":
 * milestones come only from real account data, and the track comes from the account type,
 * never from the RSVP "joining as" answer.
 */
export type JourneyTrack = 'seeker' | 'business' | 'setup';

export interface SeekerFacts {
  hasBasics: boolean; // name + title, or an imported CV
  isStudent: boolean;
  hasEvidence: boolean; // students: study/projects/skills; professionals: experience
  hasExport: boolean; // at least one CV export
  isPublic: boolean;
  certified: boolean;
}
export interface BusinessFacts {
  connections: number;
  hasCompany: boolean;
  jobs: number;
  applicants: number;
}

export interface JourneyStep { key: string; title: string; promise: string; detail: string; done: boolean; to: string; action: string }
export interface Journey { track: JourneyTrack; steps: JourneyStep[]; doneCount: number; next: JourneyStep | null; firstWin: boolean }

export function journeyTrack(userType: string | null | undefined, onboarded: boolean): JourneyTrack {
  if (!onboarded || !userType) return 'setup';
  return userType === 'employer' ? 'business' : 'seeker';
}

/** One next suggestion after the CV win, chosen from real progress. */
export function seekerExplore(f: SeekerFacts): { to: string; action: string; detail: string } {
  if (!f.isPublic) return { to: PROFILE_QR_DESTINATION, action: 'Share my profile QR', detail: 'Turn your profile on and share it with the people you just met.' };
  if (!f.certified) return { to: '/certification', action: 'Get certified for free', detail: 'Certification is free right now and helps employers find you.' };
  return { to: '/jobs', action: 'Explore jobs', detail: 'Browse roles that match what you can offer.' };
}

export function buildSeekerJourney(f: SeekerFacts): Journey {
  const explore = seekerExplore(f);
  const steps: JourneyStep[] = [
    { key: 'win', title: 'Choose a useful win', promise: 'Build a CV you can send.', detail: 'Import an existing CV or start from your confirmed details. Neither is required.', done: f.hasBasics, to: '/profile', action: 'Start my CV' },
    { key: 'evidence', title: 'Add evidence, not filler', promise: "Show what you're good at.",
      detail: f.isStudent ? 'Add your studies, projects and volunteering. Real work only, nothing invented.' : 'Add your roles, outcomes and strengths. Your job search stays private.',
      done: f.hasEvidence, to: '/profile', action: f.isStudent ? 'Add study & projects' : 'Add experience' },
    { key: 'export', title: 'Review and export', promise: 'Your CV, ready to share.', detail: 'Check the real document, fix anything missing, then download a PDF.', done: f.hasExport, to: '/profile/resume-editor', action: 'Open my CV' },
    { key: 'explore', title: 'Choose what comes next', promise: 'Take one more useful step.', detail: explore.detail, done: f.hasExport && f.isPublic && f.certified, to: explore.to, action: explore.action },
  ];
  return finish('seeker', steps, f.hasExport);
}

export function buildBusinessJourney(f: BusinessFacts): Journey {
  const steps: JourneyStep[] = [
    { key: 'reconnect', title: 'Reconnect', promise: 'Keep conversations useful.', detail: 'Only the people you actually connected with, saved in one place.', done: f.connections > 0, to: '/connections', action: 'Open my contacts' },
    { key: 'company', title: 'Confirm the company', promise: 'The right workspace, the right access.', detail: 'Create or join your company so hiring actions use the correct permissions.', done: f.hasCompany, to: '/organization/settings', action: 'Confirm my company' },
    { key: 'role', title: 'Prepare a real role', promise: 'A ready-to-review vacancy.', detail: 'Draft the role, preview it, and publish only when you choose.', done: f.jobs > 0, to: '/employer-dashboard?tab=jobs', action: 'Draft a role' },
    { key: 'hire', title: 'Continue hiring', promise: 'Build a hiring rhythm.', detail: 'Review applicants or browse certified, verified candidates. Chat opens once you are connected.', done: f.applicants > 0, to: f.jobs > 0 ? '/employer-dashboard?tab=jobs' : '/employer-dashboard?tab=discover', action: f.jobs > 0 ? 'Review applicants' : 'Browse candidates' },
  ];
  return finish('business', steps, f.jobs > 0);
}

function finish(track: JourneyTrack, steps: JourneyStep[], firstWin: boolean): Journey {
  const next = steps.find((s) => !s.done) || null;
  return { track, steps, doneCount: steps.filter((s) => s.done).length, next, firstWin };
}

/** Show the invitation only when there is something left to do and the person hasn't said "Later". */
export function shouldInvite(j: Journey | null, dismissedAt: string | null | undefined): boolean {
  return !!j && !!j.next && !dismissedAt;
}

export const JOURNEY_COPY = {
  seeker: { eyebrow: 'Your next introduction', title: 'Keep the conversation going', body: 'Build a profile and CV that show what you can bring to your next opportunity.', cta: 'Build my CV', later: 'Later, back to my pass' },
  business: { eyebrow: 'After the event', title: 'Make the next hiring step easier', body: 'Keep your contacts together, then prepare a role for the people you want to reach.', cta: 'Set up my hiring workspace', later: 'Later, keep networking' },
  setup: { eyebrow: 'When you are ready', title: 'Leave with more than a contact', body: 'Set up LANSA in a few minutes to build your CV or start hiring.', cta: 'Set up my LANSA', later: 'Later' },
} as const;
