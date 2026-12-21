import { describe, expect, test } from 'bun:test';
import { validateQuestions, validateAnswers, cleanAnswers, guestSteps, sanitizeDraft, normalizePassCode, resolveEventReturn, draftUsableBy, isSafeSlug } from './eventModel.ts';

const qs = [
  { id: 'q1', label: 'What do you study?', type: 'short_text', required: true },
  { id: 'q2', label: 'Level', type: 'single_choice', options: ['Beginner', 'Advanced'] },
  { id: 'q3', label: 'Topics', type: 'multi_choice', options: ['A', 'B', 'C'] },
  { id: 'q4', label: 'Bringing a laptop?', type: 'yes_no' },
];

describe('event questions', () => {
  test('accepts a valid set and rejects duplicates, empty labels and short option lists', () => {
    expect(validateQuestions(qs)).toBeNull();
    expect(validateQuestions([qs[0], { ...qs[1], id: 'q1' }])).toMatch(/same id/);
    expect(validateQuestions([{ ...qs[0], label: ' ' }])).toMatch(/label/);
    expect(validateQuestions([{ ...qs[1], options: ['Only'] }])).toMatch(/2 to 10/);
    expect(validateQuestions(Array.from({ length: 13 }, (_, i) => ({ id: `q${i}`, label: 'x', type: 'short_text' })))).toMatch(/At most/);
  });
  test('required answers and option membership are enforced', () => {
    expect(validateAnswers(qs, {})).toMatch(/Please answer/);
    expect(validateAnswers(qs, { q1: 'Law', q2: 'Expert' })).toMatch(/Pick an option/);
    expect(validateAnswers(qs, { q1: 'Law', q3: ['A', 'Z'] })).toMatch(/Pick from/);
    expect(validateAnswers(qs, { q1: 'Law', q2: 'Beginner', q3: ['A'], q4: true })).toBeNull();
  });
  test('unknown and empty answers are dropped', () => {
    expect(cleanAnswers(qs, { q1: 'Law', q3: [], hacker: 'x' })).toEqual({ q1: 'Law' });
  });
});

describe('guest steps', () => {
  test('student skips organization; empty set skips questions; signed-in skips account', () => {
    expect(guestSteps('student', 0, false)).toEqual(['start', 'account']);
    expect(guestSteps('company', 2, false)).toEqual(['start', 'org', 'questions', 'account']);
    expect(guestSteps('company', 0, true)).toEqual(['start', 'org']);
  });
  test('draft never carries a password and must match the event', () => {
    const d = sanitizeDraft({ slug: 'konekta', first: 'Ana', password: 'secret', role: 'admin' }, 'konekta');
    expect(d.password).toBeUndefined();
    expect(d.role).toBeNull();
    expect(sanitizeDraft({ slug: 'other' }, 'konekta')).toBeNull();
  });
  test('pass codes normalise for manual entry', () => {
    expect(normalizePassCode(' ab3d-efgh 2345 ')).toBe('AB3DEFGH2345');
  });
});

describe('event return resolver', () => {
  const intent = { slug: 'konekta', draft: 'x' };
  test('resumes a confirmed user with their own intent from the root or generic callback', () => {
    expect(resolveEventReturn({ pathname: '/', confirmed: true, intent })).toBe('/e/konekta');
    expect(resolveEventReturn({ pathname: '/auth/callback', confirmed: true, intent })).toBe('/e/konekta');
    expect(resolveEventReturn({ pathname: '/onboarding', confirmed: true, intent })).toBe('/e/konekta');
  });
  test('leaves everyone else on standard routing', () => {
    expect(resolveEventReturn({ pathname: '/', confirmed: true, intent: null })).toBeNull();
    expect(resolveEventReturn({ pathname: '/', confirmed: false, intent })).toBeNull();
    expect(resolveEventReturn({ pathname: '/jobs', confirmed: true, intent })).toBeNull();
  });
  test('explicit entry from a pass is not overridden by an old RSVP intent', () => {
    expect(resolveEventReturn({ pathname: '/onboarding', confirmed: true, intent, eventAppEntry: true })).toBeNull();
    expect(resolveEventReturn({ pathname: '/employer-dashboard', confirmed: true, intent, eventAppEntry: true })).toBeNull();
  });
  test('only accepts safe internal slugs', () => {
    for (const slug of ['//evil.com', 'https://x', '../admin', 'KONEKTA', 'a/b', '', '-x']) {
      expect(resolveEventReturn({ pathname: '/', confirmed: true, intent: { slug } })).toBeNull();
    }
    expect(isSafeSlug('konekta-2027')).toBe(true);
  });
});

describe('shared-device draft ownership', () => {
  test('never hands one guest draft to a different account', () => {
    expect(draftUsableBy({ owner: 'a@x.com' }, 'b@x.com')).toBe(false);
    expect(draftUsableBy({ owner: 'a@x.com' }, 'A@x.com')).toBe(true);
    expect(draftUsableBy({}, 'b@x.com')).toBe(false);
    expect(draftUsableBy({}, null)).toBe(true);
  });
});

import { isCoreQuestionLabel, brandTokens, showHostLine, connectedAfterCheckIn } from './eventModel.ts';
import { isOwnPortraitUrl } from './contactCard.ts';

describe('core RSVP fields are never asked twice', () => {
  const q = (id, label) => ({ id, label, type: 'short_text' });
  test('blocks name, email, password, role and company repeats by canonical label', () => {
    for (const l of ['First name', 'E-mail address', 'Password', 'Are you a student?', 'Company name', 'Organisation']) {
      expect(validateQuestions([q('a', l)], { core: true })).toMatch(/already asked/);
    }
    expect(isCoreQuestionLabel('What do you study?')).toBe(false);
  });
  test('blocks the same label twice but leaves existing sets alone when unchanged', () => {
    expect(validateQuestions([q('a', 'Dietary needs'), q('b', 'dietary needs!')], { core: true })).toMatch(/twice/);
    expect(validateQuestions([q('a', 'Email')])).toBeNull();
  });
});

describe('event brand color', () => {
  test('picks a readable foreground', () => {
    expect(brandTokens('#FFE066').onAccent).toBe('233 61% 27%');
    expect(brandTokens('#191f71').onAccent).toBe('0 0% 100%');
    expect(brandTokens('orange')).toBeNull();
  });
  test('hides the host line when it repeats the title', () => {
    expect(showHostLine('Konekta', 'Konektá')).toBe(false);
    expect(showHostLine('UoC Students', 'Konektá')).toBe(true);
  });
});

describe('connections after check-in', () => {
  const pairs = [
    { key: 'A|B', created_at: '2027-01-15T23:00:00Z', a: '2027-01-15T22:00:00Z', b: '2027-01-15T22:30:00Z' },
    { key: 'A|B', created_at: '2027-01-15T23:10:00Z', a: '2027-01-15T22:00:00Z', b: '2027-01-15T22:30:00Z' }, // repeat / reverse scan
    { key: 'A|C', created_at: '2027-01-15T23:00:00Z', a: '2027-01-15T22:00:00Z', b: null },
    { key: 'B|D', created_at: '2027-01-10T12:00:00Z', a: '2027-01-15T22:30:00Z', b: '2027-01-15T22:40:00Z' }, // saved before the event
    { key: 'A|D', created_at: '2027-01-16T03:00:00Z', a: '2027-01-15T22:00:00Z', b: '2027-01-15T22:40:00Z' }, // after end
  ];
  test('counts each pair once and only when both were checked in before the end', () => {
    const ends = '2027-01-16T02:00:00Z';
    const unique = new Map(); pairs.forEach((p) => { if (!unique.has(p.key)) unique.set(p.key, p); });
    const after = [...unique.values()].filter((p) => connectedAfterCheckIn(p, p.a, p.b, ends));
    expect(unique.size).toBe(4);
    expect(after.map((p) => p.key)).toEqual(['A|B']);
  });
});

describe('portrait origin', () => {
  const base = 'https://hrmklkcdxkeyttboosgr.supabase.co';
  test('accepts only own uploads from project storage', () => {
    expect(isOwnPortraitUrl(`${base}/storage/v1/object/public/user-uploads/profile-images/u1/p.jpg`, 'u1', base)).toBe(true);
    expect(isOwnPortraitUrl(`${base}/storage/v1/object/public/user-uploads/profile-images/u2/p.jpg`, 'u1', base)).toBe(false);
    expect(isOwnPortraitUrl(`https://evil.test/storage/v1/object/public/user-uploads/profile-images/u1/p.jpg`, 'u1', base)).toBe(false);
    expect(isOwnPortraitUrl(`${base}/storage/v1/object/public/user-uploads/profile-images/u1/../u2/p.jpg`, 'u1', base)).toBe(false);
  });
});

import { roleText, guestSteps as gs2 } from './eventModel.ts';
describe('guest role wording', () => {
  test('individual/organization events never call guests students', () => {
    expect(roleText('student', 'individual_organization').label).toBe('Guest');
    expect(roleText('student', 'individual_organization').hint).toContain('alumni');
    expect(roleText('company', 'individual_organization').label).toBe('Organization representative');
  });
  test('other events keep student/company wording', () => {
    expect(roleText('student', null).choice).toBe("I'm a student");
    expect(roleText('company', 'student_company').label).toBe('Company representative');
  });
  test('empty question sets still skip the questions step', () => expect(gs2('student', 0, false)).toEqual(['start', 'account']));
});
import { publicSponsors } from './eventModel.ts';
test('only approved sponsors with a logo are public', () => expect(publicSponsors([{ name: 'A' }, { name: 'B', logo_url: 'x', approved: true }, { name: 'C', logo_url: 'y' }]).map((s) => s.name)).toEqual(['B']));
