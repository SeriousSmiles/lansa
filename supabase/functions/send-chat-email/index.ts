// Sends the email for one notification. The caller passes only the notification id; who gets the
// email and what it says are read from the database, so a request can never redirect or forge one.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import { z } from 'https://esm.sh/zod@3.23.8';
import { EMAILED_TYPES, otherPartyId, shouldSendAudienceNotification } from './notificationAudience.ts';
import { loadPeople, type EmailPerson } from '../_shared/emailPeople.ts';
import { FROM } from '../_shared/emailLayout.ts';
import {
  generateApplicationAcceptedEmail, generateChatAcceptedEmail, generateChatRequestEmail, generateEmployerInterestEmail,
  generateEmployerNudgeEmail, generateJobApplicationEmail, generateMatchCreatedEmail, generateNewMessageEmail, type Email,
} from '../_shared/emailTemplates.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const Body = z.object({ notification_id: z.string().uuid() });
/** Only fresh notifications are emailed, so old ids cannot be replayed. */
const MAX_AGE_MS = 60 * 60 * 1000;

const card = (p?: EmailPerson | null) => (p?.displayName ? { name: p.displayName, subtitle: p.subtitle, image: p.image } : null);
const threadIdFrom = (url?: string | null) => url?.match(/\/chat\/([0-9a-f-]{36})/i)?.[1] ?? null;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: 'notification_id is required' }, 400);

    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: n, error: nErr } = await supabase.from('notifications')
      .select('id, user_id, type, message, action_url, metadata, created_at, emailed_at')
      .eq('id', parsed.data.notification_id).maybeSingle();
    if (nErr) throw nErr;
    if (!n) return json({ message: 'Notification not found' }, 404);
    if (!(EMAILED_TYPES as readonly string[]).includes(n.type)) return json({ message: 'This notification has no email' });
    if (n.emailed_at) return json({ message: 'Already emailed' });
    if (Date.now() - new Date(n.created_at).getTime() > MAX_AGE_MS) return json({ message: 'Notification too old to email' });

    const metadata = (n.metadata && typeof n.metadata === 'object' ? n.metadata : {}) as Record<string, unknown>;
    const threadId = (typeof metadata.thread_id === 'string' && metadata.thread_id) || threadIdFrom(n.action_url);
    let otherId = otherPartyId(n.type, metadata);

    // Older notification writers did not name the other person; the chat thread does.
    let lastMessage: string | null = null;
    if (threadId && (!otherId || n.type === 'message_received')) {
      if (n.type === 'message_received') {
        const { data: msg } = await supabase.from('chat_messages').select('sender_id, body')
          .eq('thread_id', threadId).neq('sender_id', n.user_id).order('created_at', { ascending: false }).limit(1).maybeSingle();
        otherId = otherId || msg?.sender_id || null;
        lastMessage = typeof msg?.body === 'string' ? msg.body : null;
      } else {
        const { data: thread } = await supabase.from('chat_threads').select('participant_ids').eq('id', threadId).maybeSingle();
        otherId = (thread?.participant_ids as string[] | undefined)?.find((id) => id !== n.user_id) ?? null;
      }
    }

    const people = await loadPeople(supabase, [n.user_id, otherId]);
    const recipient = people.get(n.user_id);
    const other = otherId ? people.get(otherId) : null;

    if (!shouldSendAudienceNotification(n.type, n.user_id, otherId, recipient?.userType ?? null, other?.userType ?? null, metadata)) {
      return json({ message: 'Notification does not apply to this recipient' });
    }

    // The address always belongs to the notification's owner.
    let to = recipient?.email ?? null;
    if (!to) {
      const { data } = await supabase.auth.admin.getUserById(n.user_id);
      to = data?.user?.email ?? null;
    }
    if (!to) return json({ message: 'User has no email' });

    const hi = recipient?.greeting || 'there';
    const action = n.action_url || undefined;
    let email: Email;
    switch (n.type) {
      case 'chat_request_received':
        email = generateChatRequestEmail({ recipientName: hi, requester: card(other), introNote: n.message?.match(/"([^"]+)"/)?.[1] ?? null, actionUrl: action || '/notifications' });
        break;
      case 'chat_request_accepted':
        email = metadata.kind === 'application_accepted'
          ? generateApplicationAcceptedEmail({ recipientName: hi, employer: card(other), jobTitle: typeof metadata.job_title === 'string' ? metadata.job_title : null, threadUrl: action || '/chat' })
          : generateChatAcceptedEmail({ recipientName: hi, other: card(other), threadUrl: action || '/chat' });
        break;
      case 'message_received':
        email = generateNewMessageEmail({ recipientName: hi, sender: card(other), messagePreview: lastMessage || '', threadUrl: action || '/chat' });
        break;
      case 'employer_interest_received':
        email = generateEmployerInterestEmail({ recipientName: hi, employer: card(other), dashboardUrl: action || '/dashboard' });
        break;
      case 'employer_nudge_received':
        email = generateEmployerNudgeEmail({ recipientName: hi, employer: card(other), dashboardUrl: action || '/dashboard' });
        break;
      case 'match_created':
        email = generateMatchCreatedEmail({ recipientName: hi, recipientIsEmployer: !!recipient?.isEmployer, other: card(other), threadUrl: action || '/chat' });
        break;
      case 'job_application_received': {
        let jobTitle = n.message?.match(/"([^"]+)"/)?.[1] ?? '';
        let coverNote: string | null = null;
        if (typeof metadata.job_id === 'string') {
          const { data: job } = await supabase.from('job_listings_v2').select('title').eq('id', metadata.job_id).maybeSingle();
          jobTitle = job?.title || jobTitle;
        }
        if (typeof metadata.application_id === 'string') {
          const { data: app } = await supabase.from('job_applications_v2').select('cover_note').eq('id', metadata.application_id).maybeSingle();
          coverNote = app?.cover_note || null;
        }
        email = generateJobApplicationEmail({ recipientName: hi, applicant: card(other), jobTitle, coverNote, applicantsUrl: action || '/employer-dashboard?tab=jobs' });
        break;
      }
      default:
        return json({ message: 'This notification has no email' });
    }

    // Claim before sending so two calls for one notification cannot both send.
    const { data: claimed, error: claimErr } = await supabase.from('notifications')
      .update({ emailed_at: new Date().toISOString() }).eq('id', n.id).is('emailed_at', null).select('id');
    if (claimErr) throw claimErr;
    if (!claimed?.length) return json({ message: 'Already emailed' });

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json', 'Idempotency-Key': `notification-${n.id}` },
      body: JSON.stringify({ from: FROM, to: [to], subject: email.subject, html: email.html }),
    });
    if (!res.ok) {
      const detail = await res.text();
      console.error('[send-chat-email] Resend error', res.status, detail);
      await supabase.from('notifications').update({ emailed_at: null }).eq('id', n.id);
      return json({ error: 'Email could not be sent' }, 502);
    }
    console.log('[send-chat-email] sent', { notification: n.id, type: n.type });
    return json({ success: true });
  } catch (error) {
    console.error('[send-chat-email] Error:', error);
    return json({ error: 'Internal server error' }, 500);
  }
});
