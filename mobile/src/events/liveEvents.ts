import type { Database, Json } from '../../../src/integrations/supabase/types';
import { client } from '../client';
import { cleanAnswers, validateAnswers } from '../../../src/lib/events/eventModel';
import { type Campaign, type Contact, type Events, type EventQuestion } from './store';
import { TOKEN_RE } from './codes';

const fields =
  'id,slug,title,venue,event_date,start_time,time_note,timezone,cover_url,registration_open,role_style,student_questions,company_questions,is_published,listing_status' as const;
type EventRow = Pick<
  Database['public']['Tables']['event_campaigns']['Row'],
  | 'id'
  | 'slug'
  | 'title'
  | 'venue'
  | 'event_date'
  | 'start_time'
  | 'time_note'
  | 'timezone'
  | 'cover_url'
  | 'registration_open'
  | 'role_style'
  | 'student_questions'
  | 'company_questions'
>;
function campaign(e: EventRow): Campaign {
  const date = e.event_date
    ? new Date(e.event_date + 'T12:00:00Z').toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : 'Date to be confirmed';
  return {
    id: e.id,
    slug: e.slug,
    title: e.title,
    venue: e.venue || '',
    when: [
      date,
      e.start_time
        ? e.start_time.slice(0, 5) + ' ' + (e.timezone || 'America/Curacao')
        : e.time_note || 'Time to be confirmed',
    ].join(' · '),
    photo: e.cover_url,
    open: e.registration_open !== false,
    labels:
      e.role_style === 'individual_organization'
        ? ['Individual', 'Organization']
        : ['Student', 'Company'],
    studentQuestions: (e.student_questions || []) as unknown as EventQuestion[],
    companyQuestions: (e.company_questions || []) as unknown as EventQuestion[],
  };
}
export function liveEvents(uid: string): Events {
  const db = client();
  function checked<T>(r: { data: T; error: { message: string } | null }): T {
    if (r.error) throw new Error(r.error.message);
    return r.data;
  }
  async function ownCard(id: string) {
    return checked(
      await db
        .from('event_contact_cards')
        .select(
          'share_token,is_shared,headline,share_org,share_email,share_phone,email,phone,photo_url,share_photo',
        )
        .eq('registration_id', id)
        .eq('user_id', uid)
        .maybeSingle(),
    );
  }
  type Shared = {
    status?: string;
    first_name?: string;
    last_name?: string;
    headline?: string;
    organization_name?: string;
    event_title?: string;
    event_slug?: string;
    share_token?: string;
    phone?: string;
    email?: string;
    photo_url?: string;
    connected?: boolean;
  };
  function contact(c: Shared): Contact {
    return {
      name: [c.first_name, c.last_name].filter(Boolean).join(' ') || 'Attendee',
      headline: c.headline || '',
      org: c.organization_name || '',
      event: c.event_title || '',
      slug: c.event_slug || '',
      token: c.share_token,
      email: c.email,
      phone: c.phone,
      photo: c.photo_url,
      connected: c.connected,
    };
  }
  async function preview(c: Campaign, token: string) {
    if (!TOKEN_RE.test(token)) throw new Error('This contact card is invalid.');
    const row = checked(await db.rpc('get_event_card', { p_token: token })) as Shared;
    if (row?.status === 'self') throw new Error('This is your own contact card.');
    if (row?.status === 'not_registered')
      throw new Error('Register for this event before saving a contact.');
    if (row?.status !== 'ok') throw new Error('This attendee is not sharing this card.');
    if (row.event_slug !== c.slug)
      throw new Error('Open the event where you met this person and scan again.');
    return contact(row);
  }
  return {
    demo: false,
    async list() {
      const today = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Curacao',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date());
      const [registrations, publicEvents] = await Promise.all([
        db.from('event_registrations').select('campaign_id').eq('user_id', uid),
        db
          .from('event_campaigns')
          .select(fields)
          .eq('is_published', true)
          .eq('listing_status', 'listed')
          .or('event_date.is.null,event_date.gte.' + today)
          .order('event_date'),
      ]);
      const ids = (checked(registrations) || []).map((r) => r.campaign_id);
      const mine = ids.length
        ? (
            checked(
              await db
                .from('event_campaigns')
                .select(fields)
                .in('id', ids)
                .order('event_date', { ascending: false }),
            ) || []
          ).map(campaign)
        : [];
      return {
        mine,
        open: (checked(publicEvents) || []).filter((e) => !ids.includes(e.id)).map(campaign),
      };
    },
    async invite(slug) {
      const e = checked(
        await db
          .from('event_campaigns')
          .select(fields)
          .eq('slug', slug)
          .eq('is_published', true)
          .maybeSingle(),
      );
      if (!e) throw new Error('This invitation is unavailable. Check the link with your host.');
      return campaign(e);
    },
    async ticket(e) {
      const r = checked(
        await db
          .from('event_registrations')
          .select('id,first_name,last_name,organization_name,pass_code,checked_in_at')
          .eq('campaign_id', e.id)
          .eq('user_id', uid)
          .maybeSingle(),
      );
      return r
        ? {
            id: r.id,
            first: r.first_name,
            last: r.last_name,
            org: r.organization_name || '',
            code: r.pass_code,
            checked: !!r.checked_in_at,
          }
        : null;
    },
    async join(e, f) {
      const questions = f.role === 'student' ? e.studentQuestions : e.companyQuestions,
        issue = validateAnswers(questions, f.answers);
      if (issue) throw new Error(issue);
      checked(
        await db.rpc('register_for_event', {
          p_slug: e.slug,
          p_role: f.role,
          p_first_name: f.first.trim(),
          p_last_name: f.last.trim(),
          p_organization_name: f.role === 'company' ? f.org.trim() : '',
          p_answers: cleanAnswers(questions, f.answers) as Json,
        }),
      );
    },
    async card(t) {
      const r = await ownCard(t.id);
      return r
        ? {
            token: r.share_token,
            shared: r.is_shared,
            headline: r.headline || '',
            org: r.share_org,
            phone: r.share_phone ? r.phone : null,
            email: r.share_email ? r.email : null,
          }
        : null;
    },
    async sharing(e, t, enabled) {
      const current = await ownCard(t.id);
      const prior =
        current ??
        checked(
          await db
            .from('event_contact_cards')
            .select('headline,phone,photo_url,share_phone,share_email,share_org,share_photo')
            .eq('user_id', uid)
            .order('updated_at', { ascending: false })
            .limit(1)
            .maybeSingle(),
        );
      checked(
        await db.rpc('save_event_card', {
          p_campaign_id: e.id,
          p_headline: prior?.headline || '',
          p_phone: prior?.phone ?? null,
          p_photo_url: prior?.photo_url ?? null,
          p_share_phone: prior?.share_phone || false,
          p_share_email: prior?.share_email || false,
          p_share_org: prior?.share_org || false,
          p_share_photo: prior?.share_photo || false,
          p_is_shared: enabled,
        } as unknown as Database['public']['Functions']['save_event_card']['Args']),
      );
    },
    preview,
    async connect(e, token, method) {
      await preview(e, token);
      const res = checked(
        await db.rpc('save_event_connection', { p_token: token, p_method: method }),
      ) as { status?: string };
      if (!['created', 'already'].includes(res?.status || ''))
        throw new Error(
          'This connection could not be saved. Check that you are registered for the same event.',
        );
    },
    async contacts() {
      return (checked(await db.rpc('my_event_connections')) || []).map((r) =>
        contact({ ...r, connected: true }),
      );
    },
  };
}
