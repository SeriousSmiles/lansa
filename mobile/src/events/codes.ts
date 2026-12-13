// Same contact-card format as the web event scanner in src/lib/events/contactCard.ts.
// Pure rules for event contact cards, scanned codes, phone numbers and event times.
// The database (save_event_card, save_event_connection) enforces the same phone and token rules.

export const CARD_ORIGIN = 'https://lansa.online';
export const TOKEN_RE = /^[A-Za-z0-9_-]{24}$/;
const esc = (v: string) =>
  v
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');

/** Fold a content line at 75 octets (RFC 6350 / 2425), never splitting a UTF-8 character. */
export function foldLine(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = '';
  let bytes = 0;
  let limit = 75;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (bytes + b > limit) {
      out.push(cur);
      cur = '';
      bytes = 0;
      limit = 74;
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}

export type VCardInput = {
  first: string;
  last: string;
  org?: string | null;
  title?: string | null;
  phone?: string | null;
  email?: string | null;
  token: string;
  eventTitle?: string;
};

/** vCard 3.0 (best supported by iOS and Android Contacts) with only the fields the owner chose to share. */
export function buildVCard(c: VCardInput): string {
  const first = c.first.trim(),
    last = c.last.trim();
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${esc(last)};${esc(first)};;;`,
    `FN:${esc(`${first} ${last}`.trim())}`,
  ];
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
    const i = line.indexOf(':');
    if (i < 0) continue;
    const key = line.slice(0, i).split(';')[0].toUpperCase();
    out[key] = line
      .slice(i + 1)
      .replace(/\\n/g, '\n')
      .replace(/\\([,;\\])/g, '$1');
  }
  return out;
}

export type ScanResult =
  | { kind: 'contact'; token: string }
  | { kind: 'pass'; code: string }
  | { kind: 'unknown' };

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
