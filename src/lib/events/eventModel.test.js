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
