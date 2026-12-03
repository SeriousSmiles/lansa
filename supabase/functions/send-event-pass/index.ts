// Sends the caller's own event pass to their own verified email. Queue/dedupe lives on
// event_registrations.email_status; a stale "sending" claim (>2 min) may be retried.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3.23.8';
import QRCode from 'npm:qrcode@1.5.4';

const Body = z.object({ registration_id: z.string().uuid(), origin: z.string().url().optional() });
const ALLOWED_ORIGINS = ['https://lansa.online', 'https://www.lansa.online', 'https://lansa.lovable.app'];
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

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
  const origin = parsed.data.origin && (ALLOWED_ORIGINS.includes(parsed.data.origin) || /^https:\/\/[a-z0-9-]+\.lovable\.app$/.test(parsed.data.origin)) ? parsed.data.origin : 'https://lansa.online';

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
  const { data: ev } = await admin.from('event_campaigns').select('title, slug').eq('id', claimed.campaign_id).single();
  const passUrl = `${origin}/e/${ev!.slug}/pass`;

  try {
    const png = await QRCode.toBuffer(claimed.pass_code, { type: 'png', width: 480, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#191f71', light: '#ffffff' } });
    const b64 = btoa(String.fromCharCode(...new Uint8Array(png)));
    const title = esc(ev!.title);
    const html = `<!doctype html><html><body style="margin:0;background:#f3f6fc;font-family:Arial,sans-serif;color:#191f71">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table width="100%" style="max-width:440px;background:#ffffff;border-radius:20px;overflow:hidden" cellpadding="0" cellspacing="0">
<tr><td style="background:#191f71;color:#ffffff;padding:28px 28px 22px"><div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;opacity:.75">Your pass</div>
<div style="font-size:26px;font-weight:800;margin-top:6px">${title}</div></td></tr>
<tr><td align="center" style="padding:28px">
<p style="margin:0 0 18px;font-size:15px">Hi ${esc(claimed.first_name)}, you're in. Show this code at the door.</p>
<img src="cid:event-pass-qr" width="220" height="220" alt="Your pass QR code" style="display:block;border:0"/>
<p style="margin:16px 0 4px;font-size:12px;color:#5a6390">Pass code</p>
<p style="margin:0;font-size:22px;font-weight:700;letter-spacing:3px">${esc(claimed.pass_code)}</p>
<p style="margin:24px 0 0"><a href="${passUrl}" style="display:inline-block;background:#191f71;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:700">Open my pass</a></p>
<p style="margin:14px 0 0;font-size:12px;color:#5a6390">The QR code is also attached as an image.</p>
</td></tr><tr><td align="center" style="padding:0 0 22px;font-size:11px;color:#8a92b8">Powered by Lansa</td></tr></table></td></tr></table></body></html>`;
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json', 'Idempotency-Key': `event-pass-${claimed.id}-${claimed.email_attempts + 1}` },
      body: JSON.stringify({
        from: 'Lansa <noreply@notification.lansa.online>', to: [user.email],
        subject: `Your pass for ${ev!.title}`, html,
        text: `Hi ${claimed.first_name}, you're in for ${ev!.title}. Pass code: ${claimed.pass_code}. Open your pass: ${passUrl}`,
        attachments: [{ filename: 'lansa-pass.png', content: b64, content_id: 'event-pass-qr' }],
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
