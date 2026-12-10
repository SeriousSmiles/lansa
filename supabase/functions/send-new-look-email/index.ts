// Sends the "Lansa got a new look" newsletter. Admins only. Modes: status (who may receive it),
// preview (the HTML), test (emails only the admin who asked), all (members with a recorded opt-in only).
// Fails closed: no opt-in record, a suppressed address, an unreadable list or a missing signing secret means no send.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3.23.8';
import { FROM } from '../_shared/emailLayout.ts';
import { cleanName } from '../_shared/emailPeople.ts';
import { NEW_LOOK } from '../_shared/newLookContent.ts';
import { generateNewLookEmail } from '../_shared/newLookEmail.ts';
import {
  normalizeEmail, planBroadcast, signingReady, signUnsubscribeToken, unsubscribeLinks, UNSUBSCRIBE_SCOPE,
} from '../_shared/newsletterUnsubscribe.ts';

const Body = z.object({ mode: z.enum(['status', 'preview', 'test', 'all']) });
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const firstName = (name?: string | null) => cleanName(name)?.split(' ')[0] || null;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const authHeader = req.headers.get('Authorization') || '';
    if (!authHeader.startsWith('Bearer ')) return json({ error: 'Unauthorized' }, 401);
    const url = Deno.env.get('SUPABASE_URL')!;
    const userClient = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: authHeader } } });
    const { data: claims, error: claimsError } = await userClient.auth.getClaims(authHeader.slice(7));
    if (claimsError || !claims?.claims?.sub) return json({ error: 'Unauthorized' }, 401);
    const adminId = claims.claims.sub as string;

    const db = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: role } = await db.from('user_roles').select('role').eq('user_id', adminId).eq('role', 'admin').maybeSingle();
    if (!role) return json({ error: 'Admin access required' }, 403);

    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: 'mode must be status, preview, test or all' }, 400);
    const { mode } = parsed.data;

    const secret = Deno.env.get('EMAIL_UNSUBSCRIBE_SECRET');
    const functionsBase = `${url}/functions/v1`;
    const linksFor = async (email: string) => unsubscribeLinks(await signUnsubscribeToken(email, secret!), functionsBase);

    // Reads a whole table in pages; null means "could not be read", which blocks sending.
    // deno-lint-ignore no-explicit-any
    const readAll = async <T>(page: (from: number, to: number) => any): Promise<T[] | null> => {
      const rows: T[] = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await page(from, from + 999);
        if (error) { console.error('[send-new-look-email] read failed', error); return null; }
        rows.push(...((data ?? []) as T[]));
        if (!data || data.length < 1000) return rows;
      }
    };
    const readSuppressed = async () =>
      (await readAll<{ email: string }>((a, b) => db.from('email_suppressions').select('email').eq('scope', UNSUBSCRIBE_SCOPE).order('email').range(a, b)))
        ?.map((r) => r.email) ?? null;
    const plan = async () => {
      const consents = await readAll<{ user_id: string; email: string }>((a, b) =>
        db.from('email_marketing_consents').select('user_id, email').order('user_id').range(a, b));
      const ids = (consents ?? []).map((c) => c.user_id);
      // Only members with an opt-in are ever loaded; a profile on its own is not consent.
      const members = !consents ? null : ids.length === 0 ? [] : await (async () => {
        const out: Array<{ user_id: string; name: string | null; email: string | null }> = [];
        for (let i = 0; i < ids.length; i += 200) {
          const { data, error } = await db.from('user_profiles').select('user_id, name, email').in('user_id', ids.slice(i, i + 200));
          if (error) { console.error('[send-new-look-email] read failed', error); return null; }
          out.push(...(data ?? []));
        }
        return out;
      })();
      const alreadySent = await readAll<{ user_id: string; email: string }>((a, b) =>
        db.from('broadcast_email_log').select('user_id, email').eq('campaign', NEW_LOOK.campaign).order('user_id').range(a, b));
      return planBroadcast({ members, consents, suppressed: await readSuppressed(), alreadySent, signingReady: signingReady(secret) });
    };
    const summary = (p: Awaited<ReturnType<typeof plan>>) =>
      ({ allowed: p.allowed, reason: p.reason, opted_in: p.opted_in, suppressed: p.suppressed, already_sent: p.already_sent, eligible: p.recipients.length });

    if (mode === 'status') return json({ broadcast: summary(await plan()) });

    const { data: me } = await db.from('user_profiles').select('name, email').eq('user_id', adminId).maybeSingle();
    const myEmail = normalizeEmail(me?.email) || normalizeEmail((await db.auth.admin.getUserById(adminId)).data.user?.email);

    if (mode === 'preview') {
      const page = myEmail && signingReady(secret) ? (await linksFor(myEmail)).page : 'https://lansa.online/unsubscribe';
      return json({ ...generateNewLookEmail(firstName(me?.name), page), broadcast: summary(await plan()) });
    }

    const resendKey = Deno.env.get('RESEND_API_KEY');
    if (!resendKey) return json({ error: 'Email sending is not set up' }, 500);
    if (!signingReady(secret)) return json({ error: 'Unsubscribe links cannot be signed yet, so nothing can be sent.' }, 503);
    const sendBatch = async (items: Array<{ to: string; name: string | null }>) => {
      const payload = await Promise.all(items.map(async (r) => {
        const links = await linksFor(r.to);
        const mail = generateNewLookEmail(r.name, links.page);
        return { from: FROM, to: [r.to], subject: mail.subject, html: mail.html, headers: links.headers };
      }));
      const res = await fetch('https://api.resend.com/emails/batch', {
        method: 'POST',
        headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) console.error('[send-new-look-email] batch failed', res.status, await res.text());
      return res.ok;
    };

    if (mode === 'test') {
      // The admin asked for this copy themselves, so it is sent regardless of the newsletter lists.
      if (!myEmail) return json({ error: 'Your account has no email address' }, 400);
      const ok = await sendBatch([{ to: myEmail, name: firstName(me?.name) }]);
      return ok ? json({ sent: 1, to: myEmail }) : json({ error: 'The test email could not be sent' }, 502);
    }

    // mode === 'all'
    const p = await plan();
    if (!p.allowed) return json({ error: p.reason, broadcast: summary(p) }, 409);

    let sent = 0, failed = 0, skipped = 0;
    for (let i = 0; i < p.recipients.length; i += 50) {
      // Re-read opt-outs before every batch so an unsubscribe during the send is respected.
      const suppressedNow = await readSuppressed();
      if (!suppressedNow) { failed += p.recipients.length - i; break; }
      const block = new Set(suppressedNow);
      const slice = p.recipients.slice(i, i + 50);
      const chunk = slice.filter((m) => !block.has(m.email));
      skipped += slice.length - chunk.length;
      if (chunk.length === 0) continue;
      // Claim first: if the claim cannot be written we do not send, so nobody is ever emailed twice.
      const { error: claimError } = await db.from('broadcast_email_log')
        .insert(chunk.map((m) => ({ campaign: NEW_LOOK.campaign, user_id: m.user_id, email: m.email })));
      if (claimError) { console.error('[send-new-look-email] claim failed', claimError); failed += chunk.length; continue; }
      const ok = await sendBatch(chunk.map((m) => ({ to: m.email, name: firstName(m.name) })));
      if (ok) sent += chunk.length;
      else {
        failed += chunk.length;
        await db.from('broadcast_email_log').delete().eq('campaign', NEW_LOOK.campaign).in('user_id', chunk.map((m) => m.user_id));
      }
      if (i + 50 < p.recipients.length) await new Promise((r) => setTimeout(r, 600));
    }
    console.log(`[send-new-look-email] sent ${sent}, failed ${failed}, unsubscribed meanwhile ${skipped}`);
    return json({ sent, failed, skipped_unsubscribed: skipped + p.suppressed, already_sent: p.already_sent });
  } catch (error) {
    console.error('[send-new-look-email]', error);
    return json({ error: 'Something went wrong while sending' }, 500);
  }
});
