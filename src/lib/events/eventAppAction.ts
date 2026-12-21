import { getRoleHomePath, type LansaUserType } from '@/utils/roleRoutes';

/**
 * Where "Open LANSA" on a pass leads. A finished account opens its own home; anyone else continues account setup,
 * where they pick their route. The RSVP role only words the button; it never decides the account type.
 */
export function eventAppAction(input: { hasCompletedOnboarding: boolean; userType?: LansaUserType; isAdmin?: boolean; rsvpRole?: string | null }) {
  if (input.isAdmin || input.hasCompletedOnboarding) {
    return { to: getRoleHomePath(input), label: 'Open LANSA' };
  }
  const label = input.userType === 'employer' ? 'Continue company setup'
    : input.userType === 'mentor' ? 'Continue mentor setup'
    : input.userType === 'job_seeker' ? 'Continue building my LANSA profile'
    : input.rsvpRole === 'company' ? 'Set up my company on LANSA'
    : 'Set up my LANSA account';
  return { to: '/onboarding', label };
}
