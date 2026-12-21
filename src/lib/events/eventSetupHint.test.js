import { describe, expect, test } from 'bun:test';
import { setupHintFromRsvp, seedCompanyName } from './eventSetupHint.ts';

describe('account setup after an event RSVP', () => {
  test('an organization RSVP puts both company routes first and carries the company name', () => {
    const h = setupHintFromRsvp({ guest_role: 'company', organization_name: ' Blue Bay Hotel ' });
    expect(h.employerHint).toBe(true);
    expect(h.initial).toBeNull(); // they still choose: already on LANSA, or hiring for their own company
    expect(h.company).toBe('Blue Bay Hotel');
  });
  test('an individual RSVP preselects looking for work', () => {
    expect(setupHintFromRsvp({ guest_role: 'student', organization_name: null })).toEqual({ initial: 'job_seeker', employerHint: false, company: '' });
  });
  test('no RSVP leaves the choice open, so the mentor route stays one tap away', () => {
    expect(setupHintFromRsvp(null)).toEqual({ initial: null, employerHint: false, company: '' });
  });
  test('a role picked on the sign-up screen wins over the RSVP', () => {
    expect(setupHintFromRsvp({ guest_role: 'company', organization_name: 'Blue Bay Hotel' }, 'job_seeker').initial).toBe('job_seeker');
    expect(setupHintFromRsvp({ guest_role: 'student' }, 'employer').employerHint).toBe(true);
  });
  test('the company name never replaces one already typed', () => {
    expect(seedCompanyName({ name: 'Typed Co' }, 'Blue Bay Hotel')).toEqual({ name: 'Typed Co' });
    expect(seedCompanyName(undefined, 'Blue Bay Hotel')).toEqual({ name: 'Blue Bay Hotel' });
    expect(seedCompanyName({ city: 'Willemstad' }, '')).toEqual({ city: 'Willemstad' });
  });
});
