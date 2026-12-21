import { draftKey, draftUsableBy, isSafeSlug, sanitizeDraft } from './eventModel';

/**
 * Someone who opens an event page and then sets up a LANSA account the regular way (sign up, onboarding)
 * came for the event: remember which event on this device so setup can end back on its RSVP or pass.
 * Holds only the event slug and a timestamp, never answers or personal data.
 */
export const EVENT_RETURN_KEY = 'lansa.event.return';
export const EVENT_RETURN_TTL_MS = 6 * 60 * 60 * 1000;

/** Pure: stored value → internal event path while it is still fresh, else null. */
export function pendingEventReturn(raw: string | null | undefined, now: number): string | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    if (!v || !isSafeSlug(v.slug) || typeof v.at !== 'number') return null;
    if (now < v.at || now - v.at > EVENT_RETURN_TTL_MS) return null;
    return `/e/${v.slug}`;
  } catch { return null; }
}

export function rememberEvent(slug: string, now = Date.now()) {
  if (!isSafeSlug(slug)) return;
  try { localStorage.setItem(EVENT_RETURN_KEY, JSON.stringify({ slug, at: now })); } catch { /* private mode */ }
}

export function peekEventReturn(now = Date.now()): string | null {
  try { return pendingEventReturn(localStorage.getItem(EVENT_RETURN_KEY), now); } catch { return null; }
}

/** Once the booking exists there is nothing to return to: setup then ends in LANSA. */
export function forgetEventReturn() {
  try { localStorage.removeItem(EVENT_RETURN_KEY); } catch { /* private mode */ }
}

/** An explicit app entry from a pass is not setup undertaken to finish an RSVP. */
export const enterLansaFromEvent = forgetEventReturn;

/** Where a finished account setup should land: the remembered event once, otherwise the usual home. */
export function afterSetupPath(fallback: string, now = Date.now()): string {
  const to = peekEventReturn(now);
  enterLansaFromEvent();
  return to || fallback;
}

/** Pure: the RSVP draft a just-created company account starts with; an existing draft of theirs wins. */
export function companyRsvpDraft(existing: unknown, slug: string, who: { email?: string | null; first?: string; last?: string; org?: string }) {
  const email = who.email?.toLowerCase();
  if (!email || !isSafeSlug(slug)) return null;
  const cur = sanitizeDraft(existing, slug);
  const mine = cur && draftUsableBy(cur, email) ? cur : null;
  if (mine?.role) return null; // they already chose how they are joining
  return { slug, first: mine?.first || (who.first || '').slice(0, 60), last: mine?.last || (who.last || '').slice(0, 60), role: 'company' as const, org: (who.org || '').slice(0, 120), answers: {}, step: 'start', owner: email };
}

/** Prefill the pending event's RSVP with the company just set up, so nothing is typed twice. Editable there. */
export function seedCompanyRsvp(who: { email?: string | null; first?: string; last?: string; org?: string }) {
  const path = peekEventReturn();
  if (!path) return;
  const slug = path.slice(3);
  try {
    const d = companyRsvpDraft(JSON.parse(localStorage.getItem(draftKey(slug)) || 'null'), slug, who);
    if (d) localStorage.setItem(draftKey(slug), JSON.stringify(d));
  } catch { /* the RSVP still opens, just not prefilled */ }
}
