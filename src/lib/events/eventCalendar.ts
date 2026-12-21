import { CARD_ORIGIN, foldLine } from './contactCard';

type CalInput = { id?: string; slug: string; title: string; venue?: string | null; event_date?: string | null; starts_at?: string | null; ends_at?: string | null };
export type CalendarEntry = { uid: string; title: string; location: string; details: string; allDay: boolean; start: string; end: string };

const HOUR = 3_600_000;
const nextDay = (ymd: string) => new Date(Date.parse(`${ymd}T00:00:00Z`) + 24 * HOUR).toISOString().slice(0, 10);

/**
 * What goes into a guest's calendar. A confirmed start uses the real instants (an unset end becomes one hour);
 * a date without a confirmed time becomes an all-day entry rather than an invented hour. No date → no entry.
 */
export function calendarEntry(ev: CalInput): CalendarEntry | null {
  const base = { uid: `lansa-event-${ev.id || ev.slug}@lansa.online`, title: ev.title, location: (ev.venue || '').trim(), details: `Your pass: ${CARD_ORIGIN}/e/${ev.slug}/pass` };
  const s = ev.starts_at ? Date.parse(ev.starts_at) : NaN;
  if (!Number.isNaN(s)) {
    const e = ev.ends_at ? Date.parse(ev.ends_at) : NaN;
    return { ...base, allDay: false, start: new Date(s).toISOString(), end: new Date(e > s ? e : s + HOUR).toISOString() };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ev.event_date || '')) return null;
  return { ...base, allDay: true, start: ev.event_date!, end: nextDay(ev.event_date!) }; // end is exclusive
}

const compact = (iso: string) => iso.replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const q = (o: Record<string, string>) => Object.entries(o).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');

export function googleCalendarUrl(c: CalendarEntry): string {
  const dates = c.allDay ? `${compact(c.start)}/${compact(c.end)}` : `${compact(c.start)}/${compact(c.end)}`;
  return `https://calendar.google.com/calendar/render?${q({ action: 'TEMPLATE', text: c.title, dates, details: c.details, location: c.location })}`;
}

export function outlookCalendarUrl(c: CalendarEntry): string {
  const iso = (v: string) => (c.allDay ? v : v.replace(/\.\d{3}Z$/, 'Z'));
  return `https://outlook.live.com/calendar/0/action/compose?${q({ rru: 'addevent', subject: c.title, startdt: iso(c.start), enddt: iso(c.end), allday: c.allDay ? 'true' : '', body: c.details, location: c.location })}`;
}

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');

/** iCalendar file for Apple Calendar and any other calendar app. */
export function icsFile(c: CalendarEntry, now = new Date()): string {
  const when = c.allDay
    ? [`DTSTART;VALUE=DATE:${compact(c.start)}`, `DTEND;VALUE=DATE:${compact(c.end)}`]
    : [`DTSTART:${compact(c.start)}`, `DTEND:${compact(c.end)}`];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LANSA//Events//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${c.uid}`, `DTSTAMP:${compact(now.toISOString())}`, ...when, `SUMMARY:${esc(c.title)}`,
    ...(c.location ? [`LOCATION:${esc(c.location)}`] : []), `DESCRIPTION:${esc(c.details)}`, 'END:VEVENT', 'END:VCALENDAR']
    .map(foldLine).join('\r\n') + '\r\n';
}
