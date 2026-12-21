import { describe, expect, test } from 'bun:test';
import { pendingEventReturn, companyRsvpDraft, EVENT_RETURN_TTL_MS, EVENT_RETURN_KEY, rememberEvent, enterLansaFromEvent, afterSetupPath } from './eventReturn.ts';

const NOW = 1_800_000_000_000;
const stored = (slug, ago) => JSON.stringify({ slug, at: NOW - ago });

describe('returning to the event after account setup', () => {
  test('explicit LANSA entry ends company setup in the workspace, not back on the pass', () => {
    const previous = globalThis.localStorage;
    const values = new Map();
    globalThis.localStorage = { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v), removeItem: (k) => values.delete(k) };
    try {
      rememberEvent('konekta', NOW);
      expect(values.has(EVENT_RETURN_KEY)).toBe(true);
      enterLansaFromEvent();
      expect(afterSetupPath('/employer-dashboard', NOW)).toBe('/employer-dashboard');
      rememberEvent('konekta', NOW);
      expect(afterSetupPath('/employer-dashboard', NOW)).toBe('/e/konekta');
      expect(afterSetupPath('/employer-dashboard', NOW)).toBe('/employer-dashboard');
    } finally { globalThis.localStorage = previous; }
  });
  test('a recently opened event is where setup ends', () => {
    expect(pendingEventReturn(stored('konekta', 60_000), NOW)).toBe('/e/konekta');
  });
  test('an old visit no longer redirects', () => {
    expect(pendingEventReturn(stored('konekta', EVENT_RETURN_TTL_MS + 1), NOW)).toBeNull();
  });
  test('nothing remembered, bad data or an unsafe slug keeps the usual home', () => {
    expect(pendingEventReturn(null, NOW)).toBeNull();
    expect(pendingEventReturn('not json', NOW)).toBeNull();
    expect(pendingEventReturn(stored('../admin', 1000), NOW)).toBeNull();
    expect(pendingEventReturn(JSON.stringify({ slug: 'konekta', at: NOW + 5000 }), NOW)).toBeNull();
  });
});

describe('RSVP prefill for a new company account', () => {
  const who = { email: 'Ana@Hotel.cw', first: 'Ana', last: 'Martina', org: 'Blue Bay Hotel' };
  test('starts as an organization with the company name, owned by that account', () => {
    expect(companyRsvpDraft(null, 'konekta', who)).toEqual({ slug: 'konekta', first: 'Ana', last: 'Martina', role: 'company', org: 'Blue Bay Hotel', answers: {}, step: 'start', owner: 'ana@hotel.cw' });
  });
  test('never replaces answers this account already started', () => {
    const mine = { slug: 'konekta', first: 'Ana', last: 'M', role: 'student', org: '', answers: {}, step: 'questions', owner: 'ana@hotel.cw' };
    expect(companyRsvpDraft(mine, 'konekta', who)).toBeNull();
  });
  test('keeps names already typed when only the joining choice is missing', () => {
    const mine = { slug: 'konekta', first: 'Anna', last: 'M', role: null, org: '', answers: {}, step: 'start', owner: 'ana@hotel.cw' };
    expect(companyRsvpDraft(mine, 'konekta', who)).toMatchObject({ first: 'Anna', last: 'M', role: 'company', org: 'Blue Bay Hotel' });
  });
  test("replaces a draft that belongs to nobody or someone else", () => {
    const other = { slug: 'konekta', first: 'Bo', last: 'X', role: 'student', org: '', answers: {}, step: 'start', owner: 'bo@x.cw' };
    expect(companyRsvpDraft(other, 'konekta', who)?.first).toBe('Ana');
  });
});
