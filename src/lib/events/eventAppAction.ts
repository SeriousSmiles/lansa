import { getRoleHomePath, type LansaUserType } from '@/utils/roleRoutes';

/** RSVP role never determines an attendee's career account or app destination. */
export function eventAppAction(input: { hasCompletedOnboarding: boolean; userType?: LansaUserType; isAdmin?: boolean }) {
  if (input.isAdmin || input.hasCompletedOnboarding) {
    return { to: getRoleHomePath(input), label: 'Open LANSA' };
  }
  return { to: '/onboarding', label: input.userType === 'employer' ? 'Continue company setup' : 'Continue building my LANSA profile' };
}