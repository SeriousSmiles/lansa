// Event pass email outbox worker. Two entry points, one claim rule:
//  - mode "drain" (DB trigger / retry timer, publishable key only): takes no ids, claims due rows
//    and sends each pass only to its owner's confirmed address. Bounded retries with backoff.
//  - user call with JWT + registration_id: the owner retries their own pass (also from a reopened pass page).
// Recipient is always the registration owner's verified email; Resend Idempotency-Key per pass prevents doubles.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3.23.8';
import { renderPassEmail } from '../_shared/eventPassEmail.ts';

const Body = z.union([
  z.object({ mode: z.literal('drain') }),
  z.object({ registration_id: z.string().uuid(), origin: z.string().optional() }),
]);
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const MAX_ATTEMPTS = 5;
const BACKOFF_MIN = [2, 10, 30, 120]; // minutes after attempt 1..4
const STALE_MS = 120_000;
const COLS = 'id, user_id, pass_code, first_name, email_attempts, campaign_id';

type Row = { id: string; user_id: string; pass_code: string; first_name: string; email_attempts: number; campaign_id: string };

async function deliver(admin: SupabaseClient, row: Row, email: string): Promise<'sent' | 'failed'> {
  const attempts = row.email_attempts + 1;
  try {
    const { data: ev, error } = await admin.from('event_campaigns').select('title, slug, venue, event_date, start_time, time_note, starts_at, ends_at, timezone, brand_color, host_mark').eq('id', row.campaign_id).maybeSingle();
    if (error || !ev) throw new Error('event not found');
    const mail = await renderPassEmail({ ev, firstName: row.first_name, passCode: row.pass_code });
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json', 'Idempotency-Key': `event-pass-${row.id}` },
      body: JSON.stringify({ from: 'Lansa <noreply@notification.lansa.online>', to: [email], subject: mail.subject, html: mail.html, text: mail.text, attachments: mail.attachments }),
    });
    if (!res.ok) throw new Error(`[${res.status}] ${await res.text()}`);
    await admin.from('event_registrations').update({ email_status: 'sent', email_sent_at: new Date().toISOString(), email_last_error: null, email_attempts: attempts, email_next_attempt_at: null }).eq('id', row.id);
    return 'sent';
  } catch (e) {
    const msg = String((e as Error).message || e).slice(0, 500);
    console.error('send-event-pass failed', row.id, msg);
    const wait = BACKOFF_MIN[attempts - 1];
    await admin.from('event_registrations').update({
      email_status: 'failed', email_last_error: msg, email_attempts: attempts,
      email_next_attempt_at: attempts < MAX_ATTEMPTS && wait ? new Date(Date.now() + wait * 60_000).toISOString() : null,
    }).eq('id', row.id);
    return 'failed';
  }
}

async function ownerEmail(admin: SupabaseClient, userId: string) {
  const { data } = await admin.auth.admin.getUserById(userId);
  return data?.user?.email && data.user.email_confirmed_at ? data.user.email : null;
}

// Due rows are chosen in code: nested timestamp filters inside PostgREST or() matched nothing,
// which silently left every pass email pending.
function isDue(r: { email_status: string; email_attempts: number; email_next_attempt_at: string | null; email_claimed_at: string | null }, now: number) {
  const at = (v: string | null) => (v ? Date.parse(v) : 0);
  if (r.email_status === 'pending') return !r.email_next_attempt_at || at(r.email_next_attempt_at) <= now;
  if (r.email_status === 'failed') return r.email_attempts < MAX_ATTEMPTS && !!r.email_next_attempt_at && at(r.email_next_attempt_at) <= now;
  if (r.email_status === 'sending') return !r.email_claimed_at || at(r.email_claimed_at) < now - STALE_MS;
  return false;
}

async function drain(admin: SupabaseClient) {
  const now = Date.now();
  const { data: candidates, error: qErr } = await admin.from('event_registrations')
    .select('id, email_status, email_attempts, email_next_attempt_at, email_claimed_at')
    .in('email_status', ['pending', 'failed', 'sending']).limit(200);
  if (qErr) console.error('send-event-pass drain query failed', qErr.message);
  const due = (candidates || []).filter((r) => isDue(r as any, now)).slice(0, 25);
  let sent = 0, failed = 0;
  for (const c of due) {
    const id = c.id;
    const { data: row } = await admin.from('event_registrations')
      .update({ email_status: 'sending', email_claimed_at: new Date().toISOString() })
      .eq('id', id).eq('email_status', c.email_status).select(COLS).maybeSingle();
    if (!row) continue; // claimed by someone else
    const email = await ownerEmail(admin, row.user_id);
    if (!email) {
      await admin.from('event_registrations').update({ email_status: 'failed', email_last_error: 'account email not confirmed', email_next_attempt_at: null }).eq('id', id);
      failed++; continue;
    }
    (await deliver(admin, row as Row, email)) === 'sent' ? sent++ : failed++;
  }
  // Keep the retry timer only while retries are waiting.
  const { count } = await admin.from('event_registrations').select('id', { count: 'exact', head: true })
    .or(`email_status.eq.pending,and(email_status.eq.failed,email_attempts.lt.${MAX_ATTEMPTS},email_next_attempt_at.not.is.null),email_status.eq.sending`);
  await admin.rpc('event_pass_retry_schedule', { p_on: (count || 0) > 0 });
  return { sent, failed, waiting: count || 0 };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  let parsed;
  try { parsed = Body.safeParse(await req.json()); } catch { return json({ error: 'Invalid JSON' }, 400); }
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);

  if ('mode' in parsed.data) return json(await drain(admin));

  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: { user } } = token ? await admin.auth.getUser(token) : { data: { user: null } };
  if (!user) return json({ error: 'Sign in required' }, 401);
  if (!user.email || !user.email_confirmed_at) return json({ error: 'Confirm your email first' }, 403);
  const { registration_id } = parsed.data;
  // The owner may retry pending/failed (even after automatic retries ran out) or a stale claim.
  const { data: cur0 } = await admin.from('event_registrations').select('email_status, email_claimed_at').eq('id', registration_id).eq('user_id', user.id).maybeSingle();
  if (!cur0) return json({ error: 'Pass not found' }, 404);
  const claimable = cur0.email_status === 'pending' || cur0.email_status === 'failed'
    || (cur0.email_status === 'sending' && (!cur0.email_claimed_at || Date.parse(cur0.email_claimed_at) < Date.now() - STALE_MS));
  if (!claimable) return json({ status: cur0.email_status, deduped: true });
  const { data: row, error } = await admin.from('event_registrations')
    .update({ email_status: 'sending', email_claimed_at: new Date().toISOString() })
    .eq('id', registration_id).eq('user_id', user.id).eq('email_status', cur0.email_status)
    .select(COLS).maybeSingle();
  if (error) return json({ error: 'Could not queue the email', details: error.message }, 500);
  if (!row) {
    const { data: cur } = await admin.from('event_registrations').select('email_status').eq('id', registration_id).eq('user_id', user.id).maybeSingle();
    if (!cur) return json({ error: 'Pass not found' }, 404);
    return json({ status: cur.email_status, deduped: true });
  }
  const status = await deliver(admin, row as Row, user.email);
  if (status === 'failed') await admin.rpc('event_pass_retry_schedule', { p_on: true });
  return status === 'sent' ? json({ status }) : json({ status, error: 'We could not send the email. We will keep trying.' }, 502);
});
