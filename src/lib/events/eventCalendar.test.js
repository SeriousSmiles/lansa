import { describe, expect, test } from 'bun:test';
import { calendarEntry, googleCalendarUrl, outlookCalendarUrl, icsFile } from './eventCalendar.ts';

// Let's Link: Saturday 15 January 2028, 18:00–21:00 Curaçao time (UTC-4).
const timed = { id: 'abc', slug: 'konekta', title: 'Let’s Link', venue: 'University of Curaçao campus', event_date: '2028-01-15', starts_at: '2028-01-15T22:00:00+00:00', ends_at: '2028-01-16T01:00:00+00:00' };

describe('saving an event to a calendar', () => {
  test('a timed event keeps its real start and end', () => {
    const c = calendarEntry(timed);
    expect(c).toMatchObject({ allDay: false, start: '2028-01-15T22:00:00.000Z', end: '2028-01-16T01:00:00.000Z', title: 'Let’s Link' });
    expect(c.details).toContain('https://lansa.online/e/konekta/pass');
  });
  test('Google link carries title, UTC times and place', () => {
    const u = new URL(googleCalendarUrl(calendarEntry(timed)));
    expect(u.origin + u.pathname).toBe('https://calendar.google.com/calendar/render');
    expect(u.searchParams.get('action')).toBe('TEMPLATE');
    expect(u.searchParams.get('text')).toBe('Let’s Link');
    expect(u.searchParams.get('dates')).toBe('20280115T220000Z/20280116T010000Z');
    expect(u.searchParams.get('location')).toBe('University of Curaçao campus');
  });
  test('Outlook link carries subject, times and place', () => {
    const u = new URL(outlookCalendarUrl(calendarEntry(timed)));
    expect(u.hostname).toBe('outlook.live.com');
    expect(u.searchParams.get('rru')).toBe('addevent');
    expect(u.searchParams.get('subject')).toBe('Let’s Link');
    expect(u.searchParams.get('startdt')).toBe('2028-01-15T22:00:00Z');
    expect(u.searchParams.get('enddt')).toBe('2028-01-16T01:00:00Z');
    expect(u.searchParams.get('allday')).toBeNull();
  });
  test('a date without a confirmed time is saved as all day, never with an invented hour', () => {
    const c = calendarEntry({ slug: 'konekta', title: 'T', event_date: '2028-01-31' });
    expect(c).toMatchObject({ allDay: true, start: '2028-01-31', end: '2028-02-01' });
    expect(new URL(googleCalendarUrl(c)).searchParams.get('dates')).toBe('20280131/20280201');
    expect(new URL(outlookCalendarUrl(c)).searchParams.get('allday')).toBe('true');
    expect(icsFile(c)).toContain('DTSTART;VALUE=DATE:20280131');
  });
  test('a start without an end lasts one hour', () => {
    expect(calendarEntry({ ...timed, ends_at: null }).end).toBe('2028-01-15T23:00:00.000Z');
  });
  test('no date means no calendar buttons', () => {
    expect(calendarEntry({ slug: 'konekta', title: 'T' })).toBeNull();
  });
  test('calendar file is valid for Apple and other apps', () => {
    const ics = icsFile(calendarEntry({ ...timed, venue: 'Campus; Hall A, Willemstad' }), new Date('2027-12-01T10:00:00Z'));
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('DTSTART:20280115T220000Z\r\n');
    expect(ics).toContain('DTEND:20280116T010000Z\r\n');
    expect(ics).toContain('LOCATION:Campus\\; Hall A\\, Willemstad');
    expect(ics).toContain('UID:lansa-event-abc@lansa.online');
    expect(ics.trimEnd().endsWith('END:VCALENDAR')).toBe(true);
  });
});
