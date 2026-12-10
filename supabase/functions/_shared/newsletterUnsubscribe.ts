// Newsletter opt-out and audience rules. Pure (Web Crypto only) so the browser tests and the functions share it.
// Scope: marketing mail only. Sign-in, match, message and other account emails never consult any of this.

export const UNSUBSCRIBE_SCOPE = 'marketing';
export const UNSUBSCRIBE_PAGE = 'https://lansa.online/unsubscribe';
const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
const PREFIX = 'v1';
const enc = new TextEncoder();

export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const email = raw.trim().toLowerCase();
  return email.length <= 254 && EMAIL_RE.test(email) ? email : null;
}

const toB64Url = (bytes: Uint8Array) => {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromB64Url = (text: string): Uint8Array | null => {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) return null;
  try {
    const bin = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  } catch { return null; }
};

/** A signing secret shorter than this is treated as missing, so links are never signed weakly. */
export const signingReady = (secret?: string | null): secret is string => typeof secret === 'string' && secret.length >= 32;
const hmacKey = (secret: string) =>
  crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
const signedText = (email: string) => enc.encode(`lansa-newsletter-unsubscribe.${PREFIX}.${email}`);

/** A link token for exactly one address. It carries no account id and grants nothing except opting that address out. */
export async function signUnsubscribeToken(rawEmail: string, secret: string): Promise<string> {
  const email = normalizeEmail(rawEmail);
  if (!email) throw new Error('Cannot sign an unsubscribe link for an invalid address');
  if (!signingReady(secret)) throw new Error('Unsubscribe signing secret is missing');
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(secret), signedText(email)));
  return `${PREFIX}.${toB64Url(enc.encode(email))}.${toB64Url(sig)}`;
}

/** Returns the address the token was signed for, or null for anything forged, altered or malformed. */
export async function verifyUnsubscribeToken(token: unknown, secret?: string | null): Promise<string | null> {
  if (typeof token !== 'string' || token.length > 700 || !signingReady(secret)) return null;
  const [prefix, emailPart, sigPart, extra] = token.split('.');
  if (prefix !== PREFIX || !emailPart || !sigPart || extra !== undefined) return null;
  const emailBytes = fromB64Url(emailPart);
  const sig = fromB64Url(sigPart);
  if (!emailBytes || !sig) return null;
  const decoded = new TextDecoder().decode(emailBytes);
  const email = normalizeEmail(decoded);
  if (!email || email !== decoded) return null;
  const ok = await crypto.subtle.verify('HMAC', await hmacKey(secret), sig, signedText(email));
  return ok ? email : null;
}

export function unsubscribeLinks(token: string, functionsBase: string) {
  const q = `?token=${encodeURIComponent(token)}`;
  const oneClick = `${functionsBase.replace(/\/$/, '')}/newsletter-unsubscribe${q}`;
  return {
    /** Visible footer link: a page that asks before opting out, so link scanners cannot unsubscribe anyone. */
    page: `${UNSUBSCRIBE_PAGE}${q}`,
    oneClick,
    /** RFC 8058 one-click headers; inboxes POST to the address, a GET changes nothing. */
    headers: { 'List-Unsubscribe': `<${oneClick}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  };
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  return `${local.slice(0, 1)}${'*'.repeat(Math.min(6, Math.max(2, local.length - 1)))}@${domain}`;
}

export interface SuppressionStore {
  has(email: string): Promise<boolean>;
  /** Must be safe to call twice for the same address. */
  add(email: string): Promise<void>;
}
export type UnsubscribeResult =
  | { status: 'invalid' }
  | { status: 'unsubscribed' | 'already_unsubscribed' | 'subscribed'; email: string };

/** Looks only: used when the page opens, so nothing changes until the person confirms. */
export async function checkUnsubscribe(token: unknown, secret: string | null | undefined, store: SuppressionStore): Promise<UnsubscribeResult> {
  const email = await verifyUnsubscribeToken(token, secret);
  if (!email) return { status: 'invalid' };
  return { status: (await store.has(email)) ? 'already_unsubscribed' : 'subscribed', email };
}

/** Opts the signed address out. Repeating it is harmless and says so. */
export async function applyUnsubscribe(token: unknown, secret: string | null | undefined, store: SuppressionStore): Promise<UnsubscribeResult> {
  const email = await verifyUnsubscribeToken(token, secret);
  if (!email) return { status: 'invalid' };
  if (await store.has(email)) return { status: 'already_unsubscribed', email };
  await store.add(email);
  return { status: 'unsubscribed', email };
}

export interface BroadcastMember { user_id: string; name: string | null; email: string | null }
export interface BroadcastInput {
  /** null means the read failed; any null blocks the send. */
  members: BroadcastMember[] | null;
  consents: Array<{ user_id: string; email: string }> | null;
  suppressed: string[] | null;
  alreadySent: Array<{ user_id: string; email: string }> | null;
  signingReady: boolean;
}
export interface BroadcastPlan {
  allowed: boolean;
  reason: string | null;
  opted_in: number;
  suppressed: number;
  already_sent: number;
  recipients: Array<{ user_id: string; name: string | null; email: string }>;
}

/**
 * Who may receive a newsletter. Fails closed: a member is included only with a recorded opt-in for the
 * address their account uses now, and never when that address is suppressed. Having a profile is not consent.
 */
export function planBroadcast(input: BroadcastInput): BroadcastPlan {
  const blocked = (reason: string, extra: Partial<BroadcastPlan> = {}): BroadcastPlan =>
    ({ allowed: false, reason, opted_in: 0, suppressed: 0, already_sent: 0, recipients: [], ...extra });
  if (!input.signingReady) return blocked('Unsubscribe links cannot be signed yet, so nothing can be sent.');
  if (!input.members || !input.consents || !input.suppressed || !input.alreadySent) {
    return blocked('Consent and unsubscribe records could not be checked, so nothing can be sent.');
  }
  const members = new Map(input.members.map((m) => [m.user_id, m]));
  const suppressed = new Set(input.suppressed.map((e) => normalizeEmail(e)).filter(Boolean));
  const sentIds = new Set(input.alreadySent.map((r) => r.user_id));
  const sentEmails = new Set(input.alreadySent.map((r) => normalizeEmail(r.email)).filter(Boolean));
  const seen = new Set<string>();
  const recipients: BroadcastPlan['recipients'] = [];
  let optedIn = 0, suppressedCount = 0, already = 0;
  for (const c of input.consents) {
    const member = members.get(c.user_id);
    const email = normalizeEmail(member?.email);
    // The opt-in counts only for the address that gave it.
    if (!member || !email || email !== normalizeEmail(c.email) || seen.has(email)) continue;
    seen.add(email);
    optedIn += 1;
    if (suppressed.has(email)) { suppressedCount += 1; continue; }
    if (sentIds.has(member.user_id) || sentEmails.has(email)) { already += 1; continue; }
    recipients.push({ user_id: member.user_id, name: member.name, email });
  }
  const counts = { opted_in: optedIn, suppressed: suppressedCount, already_sent: already };
  if (optedIn === 0) return blocked('No member has agreed to receive newsletters yet, so sending to members is locked.', counts);
  if (recipients.length === 0) return blocked('Everyone who agreed has already received it or has unsubscribed.', counts);
  return { allowed: true, reason: null, ...counts, recipients };
}
