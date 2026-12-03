// Pure rules for event contact cards, scanned codes, phone numbers and event times.
// The database (save_event_card, save_event_connection) enforces the same phone and token rules.

export const CARD_ORIGIN = 'https://lansa.online';
export const TOKEN_RE = /^[A-Za-z0-9_-]{24}$/;
export const E164_RE = /^\+[1-9]\d{7,14}$/;
export const CURACAO_PREFIX = '+599 9';

/** Normalise a typed phone to E.164. Local Curaçao numbers get +599 9 without doubling the 9. */
export function normalizePhone(raw: string): { e164: string | null; error?: string } {
  const s = (raw || '').trim();
  if (!s || s.replace(/[\s+]/g, '') === '5999' || s.replace(/\s/g, '') === '+5999') return { e164: null };
  if (/[^\d\s+().-]/.test(s)) return { e164: null, error: 'Use digits only, for example +599 9 512 3456.' };
  let d = s.replace(/[^\d+]/g, '');
  if (d.startsWith('00')) d = '+' + d.slice(2);
  if (!d.startsWith('+')) {
    const local = d.replace(/\D/g, '');
    if (/^[4-8]\d{6}$/.test(local)) d = '+5999' + local;          // 512 3456
    else if (/^9[4-8]\d{6}$/.test(local)) d = '+599' + local;      // 9 512 3456
    else return { e164: null, error: 'Add your country code, for example +599 9 512 3456.' };
  }
  d = '+' + d.slice(1).replace(/\D/g, '');
  if (/^\+59999[4-8]\d{6}$/.test(d)) d = '+5999' + d.slice(6);     // "+599 9" prefix plus "9 512…" typed again
  if (d.startsWith('+5999') && d.length !== 12) return { e164: null, error: 'Curaçao numbers have 7 digits after +599 9.' };
  if (!E164_RE.test(d)) return { e164: null, error: 'That does not look like a full phone number.' };
  return { e164: d };
}

export function formatPhone(e164: string | null | undefined): string {
  if (!e164) return '';
  const m = /^\+5999(\d{3})(\d{4})$/.exec(e164);
  return m ? `+599 9 ${m[1]} ${m[2]}` : e164;
}

const esc = (v: string) => v.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

/** Fold a content line at 75 octets (RFC 6350 / 2425), never splitting a UTF-8 character. */
export function foldLine(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = []; let cur = ''; let bytes = 0; let limit = 75;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (bytes + b > limit) { out.push(cur); cur = ''; bytes = 0; limit = 74; }
    cur += ch; bytes += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}

export type VCardInput = { first: string; last: string; org?: string | null; title?: string | null; phone?: string | null; email?: string | null; token: string; eventTitle?: string };

/** vCard 3.0 (best supported by iOS and Android Contacts) with only the fields the owner chose to share. */
export function buildVCard(c: VCardInput): string {
  const first = c.first.trim(), last = c.last.trim();
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${esc(last)};${esc(first)};;;`, `FN:${esc(`${first} ${last}`.trim())}`];
  if (c.org) lines.push(`ORG:${esc(c.org)}`);
  if (c.title) lines.push(`TITLE:${esc(c.title)}`);
  if (c.phone) lines.push(`TEL;TYPE=CELL:${c.phone}`);
  if (c.email) lines.push(`EMAIL;TYPE=INTERNET:${esc(c.email)}`);
  lines.push(`URL:${shareUrl(c.token)}`, `UID:urn:lansa:event-card:${c.token}`);
  if (c.eventTitle) lines.push(`NOTE:${esc(`Met at ${c.eventTitle} · LANSA`)}`);
  lines.push('END:VCARD');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}

export const shareUrl = (token: string) => `${CARD_ORIGIN}/c/${token}`;

/** Unfold and read a vCard back into fields (used by tests and the in-app scanner preview). */
export function parseVCard(text: string): Record<string, string> {
  const unfolded = text.replace(/\r\n[ \t]/g, '');
  const out: Record<string, string> = {};
  for (const line of unfolded.split(/\r\n/)) {
    const i = line.indexOf(':'); if (i < 0) continue;
    const key = line.slice(0, i).split(';')[0].toUpperCase();
    out[key] = line.slice(i + 1).replace(/\\n/g, '\n').replace(/\\([,;\\])/g, '$1');
  }
  return out;
}

export type ScanResult = { kind: 'contact'; token: string } | { kind: 'pass'; code: string } | { kind: 'unknown' };

/** Tell a contact card (vCard or share link) apart from an admission pass. */
export function classifyScan(raw: string): ScanResult {
  const s = (raw || '').trim();
  const uid = /UID:urn:lansa:event-card:([A-Za-z0-9_-]{24})/.exec(s.replace(/\r\n[ \t]/g, ''));
  if (uid) return { kind: 'contact', token: uid[1] };
  const link = /\/c\/([A-Za-z0-9_-]{24})(?:[/?#]|$|\r|\n)/.exec(s);
  if (link) return { kind: 'contact', token: link[1] };
  if (TOKEN_RE.test(s)) return { kind: 'contact', token: s };
  const pass = s.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (/^[A-Z0-9]{12}$/.test(pass) && !/BEGIN/.test(s)) return { kind: 'pass', code: pass };
  return { kind: 'unknown' };
}

/** Attendance as a whole percentage; null when nobody registered (no fabricated 0%). */
export const attendanceRate = (rsvps: number, checkins: number) => (rsvps > 0 ? Math.round((checkins / rsvps) * 100) : null);

const parts = (t: number, tz: string) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date(t)).map((x) => [x.type, x.value]));
  return p as Record<string, string>;
};

/** ISO instant → "YYYY-MM-DDTHH:mm" wall time in tz (for datetime-local inputs). */
export function utcToZonedInput(iso: string | null | undefined, tz: string): string {
  if (!iso) return '';
  const p = parts(new Date(iso).getTime(), tz);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** "YYYY-MM-DDTHH:mm" wall time in tz → ISO instant. */
export function zonedToUtc(local: string, tz: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local || '');
  if (!m) return null;
  const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  const offsetAt = (t: number) => { const p = parts(t, tz); return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - t; };
  let t = guess - offsetAt(guess);
  t = guess - offsetAt(t);
  return new Date(t).toISOString();
}

export function formatEventWhen(startsAt: string | null, endsAt: string | null, tz: string): string | null {
  if (!startsAt) return null;
  const day = new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(startsAt));
  const time = (iso: string) => new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
  return `${day}, ${time(startsAt)}${endsAt ? `–${time(endsAt)}` : ''}`;
}

export const SLUG_RE = /^[a-z0-9-]{3,40}$/;
export const slugify = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const TZ_LABELS: Record<string, string> = { 'America/Curacao': 'Curaçao time', 'America/Aruba': 'Aruba time', 'America/Caracas': 'Venezuela time', 'America/New_York': 'New York time', 'Europe/Amsterdam': 'Amsterdam time', UTC: 'UTC' };
/** Human label for the event's own time zone, so visitors abroad read the intended local time. Mirrored in eventPassEmail. */
export const tzLabel = (tz?: string | null) => { const z = tz || 'America/Curacao'; return TZ_LABELS[z] || `${z.split('/').pop()!.replace(/_/g, ' ')} time`; };
const hm = (iso: string, tz: string) => { const p = parts(Date.parse(iso), tz); return `${p.hour}:${p.minute}`; };
type SchedInput = { event_date?: string | null; start_time?: string | null; time_note?: string | null; starts_at?: string | null; ends_at?: string | null; timezone?: string | null };
/**
 * Local calendar date + local time range in the event time zone (America/Curacao by default).
 * The date is the local event_date (never the UTC date of starts_at, which can roll over); the end comes from ends_at in the zone.
 * Mirrored in supabase/functions/_shared/eventPassEmail.ts.
 */
export function eventSchedule(ev: SchedInput): { date: string | null; time: string | null } {
  const tz = ev.timezone || 'America/Curacao';
  let ymd = ev.event_date || '';
  if (!ymd && ev.starts_at) ymd = utcToZonedInput(ev.starts_at, tz).slice(0, 10);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return { date: null, time: null };
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  const date = `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  const note = (ev.time_note || '').trim();
  const t = /^(\d{2}):(\d{2})/.exec(ev.start_time || '');
  const start = t ? `${t[1]}:${t[2]}` : ev.starts_at ? hm(ev.starts_at, tz) : null;
  const end = start && ev.ends_at ? hm(ev.ends_at, tz) : null;
  const time = start ? [note, `${end ? `${start}–${end}` : start} ${tzLabel(tz)}`].filter(Boolean).join(' · ') : [note, 'time to be confirmed'].filter(Boolean).join(' · ');
  return { date, time };
}

/** Local date + "HH:mm" start/end → UTC instants; an end at or before the start is the next local day. */
export function eventInstants(date: string | null | undefined, start: string | null | undefined, end: string | null | undefined, tz: string): { starts_at: string | null; ends_at: string | null } {
  if (!date || !start) return { starts_at: null, ends_at: null };
  const s = zonedToUtc(`${date}T${start.slice(0, 5)}`, tz);
  if (!s || !end) return { starts_at: s, ends_at: null };
  let e = zonedToUtc(`${date}T${end.slice(0, 5)}`, tz);
  if (e && Date.parse(e) <= Date.parse(s)) {
    const n = new Date(Date.parse(`${date}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);
    e = zonedToUtc(`${n}T${end.slice(0, 5)}`, tz);
  }
  return { starts_at: s, ends_at: e };
}

/** Today's calendar date in a time zone, "YYYY-MM-DD". */
export function todayIn(tz: string, now = Date.now()): string {
  return utcToZonedInput(new Date(now).toISOString(), tz).slice(0, 10);
}

/** Portraits are accepted only from this project's storage, in the owner's own profile-images folder. */
export function isOwnPortraitUrl(url: string, userId?: string | null, base: string = (import.meta as any).env?.VITE_SUPABASE_URL || 'https://hrmklkcdxkeyttboosgr.supabase.co') {
  if (!url || !userId) return false;
  let u: URL; try { u = new URL(url); } catch { return false; }
  let b: URL; try { b = new URL(base); } catch { return false; }
  if (u.protocol !== 'https:' || u.origin !== b.origin || u.username || u.password) return false;
  const path = decodeURIComponent(u.pathname);
  return path.startsWith(`/storage/v1/object/public/user-uploads/profile-images/${userId}/`) && !path.includes('..');
}
