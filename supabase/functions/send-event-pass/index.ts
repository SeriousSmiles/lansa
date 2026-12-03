// Sends the caller's own event pass to their own verified email. Queue/dedupe lives on
// event_registrations.email_status; a stale "sending" claim (>2 min) may be retried.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3.23.8';
import { renderPassEmail } from '../_shared/eventPassEmail.ts';

// origin is accepted for older clients but ignored: links always point at https://lansa.online.
const Body = z.object({ registration_id: z.string().uuid(), origin: z.string().optional() });
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const url = Deno.env.get('SUPABASE_URL')!;
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'Sign in required' }, 401);
  const { data: { user }, error: uErr } = await admin.auth.getUser(token);
  if (uErr || !user) return json({ error: 'Sign in required' }, 401);
  if (!user.email || !user.email_confirmed_at) return json({ error: 'Confirm your email first' }, 403);

  let parsed;
  try { parsed = Body.safeParse(await req.json()); } catch { return json({ error: 'Invalid JSON' }, 400); }
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
  const { registration_id } = parsed.data;

  const staleBefore = new Date(Date.now() - 120_000).toISOString();
  const { data: claimed, error: cErr } = await admin.from('event_registrations')
    .update({ email_status: 'sending', email_claimed_at: new Date().toISOString() })
    .eq('id', registration_id).eq('user_id', user.id)
    .or(`email_status.in.(pending,failed),and(email_status.eq.sending,email_claimed_at.lt.${staleBefore})`)
    .select('id, pass_code, first_name, email_attempts, campaign_id').maybeSingle();
  if (cErr) return json({ error: 'Could not queue the email', details: cErr.message }, 500);
  if (!claimed) {
    const { data: cur } = await admin.from('event_registrations').select('email_status').eq('id', registration_id).eq('user_id', user.id).maybeSingle();
    if (!cur) return json({ error: 'Pass not found' }, 404);
    return json({ status: cur.email_status, deduped: true });
  }
  try {
    const { data: ev, error: eErr } = await admin.from('event_campaigns').select('title, slug, venue, event_date, start_time, time_note').eq('id', claimed.campaign_id).maybeSingle();
    if (eErr || !ev) throw new Error('event not found');
    const mail = await renderPassEmail({ ev, firstName: claimed.first_name, passCode: claimed.pass_code });
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json', // One stable key per pass: a retry after an uncertain outcome can never deliver twice.
        'Idempotency-Key': `event-pass-${claimed.id}` },
      body: JSON.stringify({
        from: 'Lansa <noreply@notification.lansa.online>', to: [user.email],
        subject: mail.subject, html: mail.html, text: mail.text, attachments: mail.attachments,
      }),
    });
    if (!res.ok) throw new Error(`[${res.status}] ${await res.text()}`);
    await admin.from('event_registrations').update({ email_status: 'sent', email_sent_at: new Date().toISOString(), email_last_error: null, email_attempts: claimed.email_attempts + 1 }).eq('id', claimed.id);
    return json({ status: 'sent' });
  } catch (e) {
    const msg = String((e as Error).message || e).slice(0, 500);
    console.error('send-event-pass failed', msg);
    await admin.from('event_registrations').update({ email_status: 'failed', email_last_error: msg, email_attempts: claimed.email_attempts + 1 }).eq('id', claimed.id);
    return json({ status: 'failed', error: 'We could not send the email. You can try again.' }, 502);
  }
});
