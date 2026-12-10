// Sends the "Lansa got a new look" newsletter. Admins only. Modes: preview (returns the HTML),
// test (emails only the admin who asked), all (every member who has not received it yet).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3.23.8';
import { FROM } from '../_shared/emailLayout.ts';
import { cleanName } from '../_shared/emailPeople.ts';
import { NEW_LOOK } from '../_shared/newLookContent.ts';
import { generateNewLookEmail } from '../_shared/newLookEmail.ts';

const Body = z.object({ mode: z.enum(['preview', 'test', 'all']) });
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
    if (!parsed.success) return json({ error: 'mode must be preview, test or all' }, 400);
    const { mode } = parsed.data;

    const { data: me } = await db.from('user_profiles').select('name, email').eq('user_id', adminId).maybeSingle();

    if (mode === 'preview') {
      const { count: total } = await db.from('user_profiles').select('user_id', { count: 'exact', head: true }).not('email', 'is', null).neq('email', '');
      const { count: already } = await db.from('broadcast_email_log').select('user_id', { count: 'exact', head: true }).eq('campaign', NEW_LOOK.campaign);
      return json({ ...generateNewLookEmail(firstName(me?.name)), recipients: total ?? 0, already_sent: already ?? 0 });
    }

    const resendKey = Deno.env.get('RESEND_API_KEY');
    if (!resendKey) return json({ error: 'Email sending is not set up' }, 500);
    const sendBatch = async (items: Array<{ to: string; name: string | null }>) => {
      const res = await fetch('https://api.resend.com/emails/batch', {
        method: 'POST',
        headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(items.map((r) => {
          const mail = generateNewLookEmail(r.name);
          return { from: FROM, to: [r.to], subject: mail.subject, html: mail.html };
        })),
      });
      if (!res.ok) console.error('[send-new-look-email] batch failed', res.status, await res.text());
      return res.ok;
    };

    if (mode === 'test') {
      const email = me?.email || (await db.auth.admin.getUserById(adminId)).data.user?.email;
      if (!email) return json({ error: 'Your account has no email address' }, 400);
      const ok = await sendBatch([{ to: email, name: firstName(me?.name) }]);
      return ok ? json({ sent: 1, to: email }) : json({ error: 'The test email could not be sent' }, 502);
    }

    // mode === 'all': everyone with an email who is not in the log for this campaign yet.
    const members: Array<{ user_id: string; name: string | null; email: string }> = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from('user_profiles').select('user_id, name, email')
        .not('email', 'is', null).neq('email', '').order('user_id').range(from, from + 999);
      if (error) throw error;
      members.push(...(data ?? []) as typeof members);
      if (!data || data.length < 1000) break;
    }
    const { data: logged, error: logError } = await db.from('broadcast_email_log').select('user_id, email').eq('campaign', NEW_LOOK.campaign).limit(100000);
    if (logError) throw logError;
    const doneIds = new Set((logged ?? []).map((r) => r.user_id));
    const seenEmails = new Set((logged ?? []).map((r) => String(r.email).toLowerCase()));
    const pending = members.filter((m) => {
      const email = m.email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || doneIds.has(m.user_id) || seenEmails.has(email)) return false;
      seenEmails.add(email);
      return true;
    });

    let sent = 0, failed = 0;
    for (let i = 0; i < pending.length; i += 50) {
      const chunk = pending.slice(i, i + 50);
      // Claim first: if the claim cannot be written we do not send, so nobody is ever emailed twice.
      const { error: claimError } = await db.from('broadcast_email_log')
        .insert(chunk.map((m) => ({ campaign: NEW_LOOK.campaign, user_id: m.user_id, email: m.email.trim().toLowerCase() })));
      if (claimError) { console.error('[send-new-look-email] claim failed', claimError); failed += chunk.length; continue; }
      const ok = await sendBatch(chunk.map((m) => ({ to: m.email.trim(), name: firstName(m.name) })));
      if (ok) sent += chunk.length;
      else {
        failed += chunk.length;
        await db.from('broadcast_email_log').delete().eq('campaign', NEW_LOOK.campaign).in('user_id', chunk.map((m) => m.user_id));
      }
      if (i + 50 < pending.length) await new Promise((r) => setTimeout(r, 600));
    }
    console.log(`[send-new-look-email] sent ${sent}, failed ${failed}, already ${doneIds.size}`);
    return json({ sent, failed, already_sent: doneIds.size });
  } catch (error) {
    console.error('[send-new-look-email]', error);
    return json({ error: 'Something went wrong while sending' }, 500);
  }
});
