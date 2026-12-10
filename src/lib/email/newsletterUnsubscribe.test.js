import { describe, expect, it } from 'vitest';
import {
  applyUnsubscribe, checkUnsubscribe, planBroadcast, signUnsubscribeToken, unsubscribeLinks, verifyUnsubscribeToken,
} from '../../../supabase/functions/_shared/newsletterUnsubscribe.ts';
import { generateNewLookEmail } from '../../../supabase/functions/_shared/newLookEmail.ts';

// Synthetic data only.
const SECRET = 'test-secret-test-secret-test-secret-0123456789';
const memoryStore = () => {
  const set = new Set();
  let writes = 0;
  return { set, writes: () => writes, has: async (e) => set.has(e), add: async (e) => { writes += 1; set.add(e); } };
};
const member = (n) => ({ user_id: `u${n}`, name: `Member ${n}`, email: `member${n}@example.test` });
const consent = (n) => ({ user_id: `u${n}`, email: `member${n}@example.test` });
const base = { members: [member(1), member(2), member(3)], consents: [], suppressed: [], alreadySent: [], signingReady: true };

describe('newsletter unsubscribe link', () => {
  it('a valid link opts out exactly the address it was signed for', async () => {
    const store = memoryStore();
    const token = await signUnsubscribeToken('  Member1@Example.test ', SECRET);
    expect(await checkUnsubscribe(token, SECRET, store)).toEqual({ status: 'subscribed', email: 'member1@example.test' });
    expect(store.set.size).toBe(0); // opening the link changes nothing
    expect(await applyUnsubscribe(token, SECRET, store)).toEqual({ status: 'unsubscribed', email: 'member1@example.test' });
    expect([...store.set]).toEqual(['member1@example.test']);
  });

  it('repeat clicks are harmless', async () => {
    const store = memoryStore();
    const token = await signUnsubscribeToken('member1@example.test', SECRET);
    await applyUnsubscribe(token, SECRET, store);
    expect((await applyUnsubscribe(token, SECRET, store)).status).toBe('already_unsubscribed');
    expect((await applyUnsubscribe(token, SECRET, store)).status).toBe('already_unsubscribed');
    expect(store.writes()).toBe(1);
    expect(store.set.size).toBe(1);
  });

  it('invalid, altered or wrongly signed links change nothing', async () => {
    const store = memoryStore();
    const token = await signUnsubscribeToken('member1@example.test', SECRET);
    const [v, , sig] = token.split('.');
    const otherEmail = btoa('member2@example.test').replace(/=+$/, '');
    const bad = [
      '', null, undefined, 42, 'not-a-token', 'v1..', `${v}.${otherEmail}.${sig}`, `${token}x`, `${token}.extra`,
      `v2.${token.slice(3)}`, await signUnsubscribeToken('member1@example.test', `${SECRET}-other`), 'a'.repeat(5000),
    ];
    for (const t of bad) {
      expect((await applyUnsubscribe(t, SECRET, store)).status, String(t).slice(0, 30)).toBe('invalid');
      expect((await checkUnsubscribe(t, SECRET, store)).status).toBe('invalid');
    }
    expect(store.set.size).toBe(0);
  });

  it('fails closed without a proper signing secret', async () => {
    const token = await signUnsubscribeToken('member1@example.test', SECRET);
    expect(await verifyUnsubscribeToken(token, undefined)).toBeNull();
    expect(await verifyUnsubscribeToken(token, 'short')).toBeNull();
    await expect(signUnsubscribeToken('member1@example.test', 'short')).rejects.toThrow();
    await expect(signUnsubscribeToken('not-an-email', SECRET)).rejects.toThrow();
  });

  it('the email carries a visible footer link and one-click headers', async () => {
    const token = await signUnsubscribeToken('member1@example.test', SECRET);
    const links = unsubscribeLinks(token, 'https://project.example.test/functions/v1/');
    expect(links.page).toBe(`https://lansa.online/unsubscribe?token=${encodeURIComponent(token)}`);
    expect(links.headers['List-Unsubscribe']).toBe(`<https://project.example.test/functions/v1/newsletter-unsubscribe?token=${encodeURIComponent(token)}>`);
    expect(links.headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
    const { html } = generateNewLookEmail('Member', links.page);
    expect(html).toContain(`href="${links.page}"`);
    expect(html).toContain('Unsubscribe from Lansa newsletters');
    expect(() => generateNewLookEmail('Member', '')).toThrow();
  });
});

describe('who may receive the newsletter', () => {
  it('having a profile is never consent: no opt-ins means the send is blocked', () => {
    const plan = planBroadcast(base);
    expect(plan.allowed).toBe(false);
    expect(plan.recipients).toEqual([]);
    expect(plan.reason).toMatch(/agreed/);
  });

  it('only members with a recorded opt-in are included', () => {
    const plan = planBroadcast({ ...base, consents: [consent(2)] });
    expect(plan.allowed).toBe(true);
    expect(plan.recipients.map((r) => r.email)).toEqual(['member2@example.test']);
  });

  it('an unsubscribed address gets no future newsletter, even with an opt-in', async () => {
    const store = memoryStore();
    await applyUnsubscribe(await signUnsubscribeToken('member2@example.test', SECRET), SECRET, store);
    const plan = planBroadcast({ ...base, consents: [consent(1), consent(2)], suppressed: [...store.set] });
    expect(plan.recipients.map((r) => r.email)).toEqual(['member1@example.test']);
    expect(plan.suppressed).toBe(1);
    const onlyOne = planBroadcast({ ...base, consents: [consent(2)], suppressed: ['MEMBER2@example.test'] });
    expect(onlyOne.allowed).toBe(false);
    expect(onlyOne.recipients).toEqual([]);
  });

  it('an opt-in does not follow a changed address or a missing account', () => {
    const plan = planBroadcast({ ...base, consents: [{ user_id: 'u1', email: 'old@example.test' }, { user_id: 'gone', email: 'gone@example.test' }] });
    expect(plan.allowed).toBe(false);
    expect(plan.opted_in).toBe(0);
  });

  it('nobody receives it twice', () => {
    const plan = planBroadcast({ ...base, consents: [consent(1), consent(3)], alreadySent: [{ user_id: 'u1', email: 'member1@example.test' }] });
    expect(plan.recipients.map((r) => r.user_id)).toEqual(['u3']);
  });

  it('blocks when any list could not be read or links cannot be signed', () => {
    for (const key of ['members', 'consents', 'suppressed', 'alreadySent']) {
      const plan = planBroadcast({ ...base, consents: [consent(1)], [key]: null });
      expect(plan.allowed, key).toBe(false);
      expect(plan.recipients, key).toEqual([]);
    }
    expect(planBroadcast({ ...base, consents: [consent(1)], signingReady: false }).allowed).toBe(false);
  });
});
