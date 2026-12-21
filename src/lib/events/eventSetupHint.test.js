import { describe, expect, test } from 'bun:test';
import { setupHintFromRsvp, seedCompanyName, setupPrefill, fillBlanks } from './eventSetupHint.ts';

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

describe('details from an RSVP or connection card offered to account setup', () => {
  const rsvp = { guest_role: 'student', first_name: ' Ana ', last_name: 'Martina' };
  test('carries the name, card headline and only the person\'s own photo', () => {
    expect(setupPrefill(rsvp, { headline: 'Front desk student', photo_url: 'https://x/mine.jpg' }, (u) => u.endsWith('mine.jpg')))
      .toEqual({ first: 'Ana', last: 'Martina', headline: 'Front desk student', photo: 'https://x/mine.jpg' });
    expect(setupPrefill(rsvp, { photo_url: 'https://elsewhere/p.jpg' }).photo).toBe('');
    expect(setupPrefill(null, null)).toEqual({ first: '', last: '', headline: '', photo: '' });
  });
  test('never replaces something the person already has, and reports what it filled', () => {
    const r = fillBlanks({ first_name: 'Anna', last_name: '', title: ' ', profile_image: null }, { first_name: 'Ana', last_name: 'Martina', title: 'Front desk student', profile_image: '' });
    expect(r.value).toEqual({ first_name: 'Anna', last_name: 'Martina', title: 'Front desk student', profile_image: null });
    expect(r.filled).toEqual(['last_name', 'title']);
  });
});
