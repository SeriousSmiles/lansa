import { describe, expect, test } from 'bun:test';
import { normalizePhone, buildVCard, parseVCard, classifyScan, attendanceRate, zonedToUtc, utcToZonedInput, foldLine, slugify } from './contactCard.ts';

const TOKEN = 'abcDEF123_-xyzABC456789q';

describe('phone numbers', () => {
  test('local Curaçao numbers get +599 9 once', () => {
    expect(normalizePhone('512 3456').e164).toBe('+59995123456');
    expect(normalizePhone('9 512 3456').e164).toBe('+59995123456');
    expect(normalizePhone('+599 9 512 3456').e164).toBe('+59995123456');
    expect(normalizePhone('+599 9 9 512 3456').e164).toBe('+59995123456');
  });
  test('international numbers are kept', () => {
    expect(normalizePhone('+1 (305) 555-0100').e164).toBe('+13055550100');
    expect(normalizePhone('0031 6 12345678').e164).toBe('+31612345678');
  });
  test('the bare suggested prefix means no phone', () => expect(normalizePhone('+599 9 ').e164).toBeNull());
  test('invalid numbers are rejected', () => {
    expect(normalizePhone('+599 9 51').error).toBeTruthy();
    expect(normalizePhone('call me').error).toBeTruthy();
    expect(normalizePhone('12345').error).toBeTruthy();
  });
});

describe('vCard', () => {
  const v = buildVCard({ first: 'Ana', last: "D'Souza; Jr", org: 'Bon, Bini', title: 'Line1\nLine2', phone: '+59995123456', email: 'ana@example.com', token: TOKEN, eventTitle: 'Konektá' });
  test('uses CRLF, begins and ends correctly', () => {
    expect(v.startsWith('BEGIN:VCARD\r\nVERSION:3.0\r\n')).toBe(true);
    expect(v.endsWith('END:VCARD\r\n')).toBe(true);
    expect(v.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
  });
  test('escapes and round-trips N/FN/TEL/EMAIL', () => {
    const f = parseVCard(v);
    expect(f.N).toBe("D'Souza; Jr;Ana;;;");
    expect(v).toContain("N:D'Souza\\; Jr;Ana;;;");
    expect(f.FN).toBe("Ana D'Souza; Jr");
    expect(f.TEL).toBe('+59995123456');
    expect(f.EMAIL).toBe('ana@example.com');
    expect(v).toContain('ORG:Bon\\, Bini');
    expect(f.TITLE).toBe('Line1\nLine2');
    expect(f.UID).toBe(`urn:lansa:event-card:${TOKEN}`);
    expect(f.URL).toBe(`https://lansa.online/c/${TOKEN}`);
  });
  test('omits fields the owner did not share', () => {
    const f = parseVCard(buildVCard({ first: 'A', last: 'B', token: TOKEN }));
    expect(f.TEL).toBeUndefined(); expect(f.EMAIL).toBeUndefined(); expect(f.ORG).toBeUndefined();
  });
  test('folds long lines at 75 octets', () => {
    const folded = foldLine('NOTE:' + 'é'.repeat(60));
    for (const l of folded.split('\r\n')) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
  });
});

describe('scanned codes', () => {
  test('contact vCard and link are recognised, passes are not contacts', () => {
    expect(classifyScan(buildVCard({ first: 'A', last: 'B', token: TOKEN }))).toEqual({ kind: 'contact', token: TOKEN });
    expect(classifyScan(`https://lansa.online/c/${TOKEN}`)).toEqual({ kind: 'contact', token: TOKEN });
    expect(classifyScan('ABCD-EFGH-JKMN').kind).toBe('pass');
    expect(classifyScan('hello world').kind).toBe('unknown');
  });
});

describe('reports and time', () => {
  test('attendance has no fake 0% when nobody registered', () => {
    expect(attendanceRate(0, 0)).toBeNull();
    expect(attendanceRate(8, 3)).toBe(38);
  });
  test('Curaçao wall time converts to UTC and back', () => {
    expect(zonedToUtc('2026-12-11T18:30', 'America/Curacao')).toBe('2026-12-11T22:30:00.000Z');
    expect(utcToZonedInput('2026-12-11T22:30:00.000Z', 'America/Curacao')).toBe('2026-12-11T18:30');
    expect(zonedToUtc('2026-07-01T09:00', 'Europe/Amsterdam')).toBe('2026-07-01T07:00:00.000Z');
  });
  test('slugify makes a stable link', () => expect(slugify('Konektá Night 2026!')).toBe('konekta-night-2026'));
});

import { eventSchedule, todayIn } from './contactCard.ts';
describe('event schedule', () => {
  test('date without a confirmed time says so and invents no hour', () => {
    expect(eventSchedule({ event_date: '2027-01-15', start_time: null, time_note: 'Evening' })).toEqual({ date: 'Friday 15 January 2027', time: 'Evening · time to be confirmed' });
  });
  test('confirmed time is shown', () => expect(eventSchedule({ event_date: '2027-01-15', start_time: '18:30:00', time_note: 'Evening' }).time).toBe('Evening · 18:30 Curaçao time'));
  test('no date means nothing announced', () => expect(eventSchedule({}).date).toBeNull());
  test('today in Curaçao', () => expect(todayIn('America/Curacao', Date.parse('2027-01-16T02:00:00Z'))).toBe('2027-01-15'));
});

import { eventInstants } from './contactCard.ts';
describe("Let's Link schedule", () => {
  const ev = { event_date: '2028-01-15', start_time: '18:00:00', time_note: null, starts_at: '2028-01-15T22:00:00Z', ends_at: '2028-01-16T01:00:00Z', timezone: 'America/Curacao' };
  test('local date and full range despite the UTC rollover', () => expect(eventSchedule(ev)).toEqual({ date: 'Saturday 15 January 2028', time: '18:00–21:00 Curaçao time' }));
  test('date falls back to the local date of starts_at, not its UTC date', () => expect(eventSchedule({ ...ev, event_date: null, start_time: null, starts_at: '2028-01-16T01:30:00Z', ends_at: null }).date).toBe('Saturday 15 January 2028'));
  test('organizer times become the right instants', () => expect(eventInstants('2028-01-15', '18:00', '21:00', 'America/Curacao')).toEqual({ starts_at: '2028-01-15T22:00:00.000Z', ends_at: '2028-01-16T01:00:00.000Z' }));
  test('an end before the start is the next local day', () => expect(eventInstants('2028-01-15', '22:00', '01:00', 'America/Curacao').ends_at).toBe('2028-01-16T05:00:00.000Z'));
  test('no start time means no instants and no invented hour', () => {
    expect(eventInstants('2028-01-15', null, '21:00', 'America/Curacao')).toEqual({ starts_at: null, ends_at: null });
    expect(eventSchedule({ event_date: '2028-01-15', timezone: 'America/Curacao' }).time).toBe('time to be confirmed');
  });
});
import { tzLabel } from './contactCard.ts';
test('time zone label comes from the event zone', () => { expect(tzLabel('America/Curacao')).toBe('Curaçao time'); expect(eventSchedule({ event_date: '2028-01-15', start_time: '18:00', timezone: 'Europe/Amsterdam' }).time).toBe('18:00 Amsterdam time'); });
