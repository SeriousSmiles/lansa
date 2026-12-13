import { toByteArray } from 'base64-js';
import {
  sampleEvent,
  ownSampleToken,
  type Campaign,
  type Contact,
  type Events,
  type RSVP,
} from './store';
import { TOKEN_RE } from './codes';
import { todayIn } from '../../../src/lib/events/contactCard';
import type { Json } from '../../../src/integrations/supabase/types';
import { client } from '../client';
import { projectUrl } from '../publicConfig';

export type CardDesign = {
  headline: string;
  phone: string | null;
  photo_url: string | null;
  share_phone: boolean;
  share_email: boolean;
  share_org: boolean;
  share_photo: boolean;
  is_shared: boolean;
};
export type EventReference = {
  request: (event: Campaign | null, action: string, args: Record<string, any>) => Promise<unknown>;
};
const check = <T>(r: { data: T; error: { message: string } | null }) => {
  if (r.error) throw new Error(r.error.message);
  return r.data;
};
const cardFields =
  'share_token,headline,phone,email,photo_url,share_phone,share_email,share_org,share_photo,is_shared';
const registrationFields =
  'id,pass_code,first_name,last_name,guest_role,organization_name,checked_in_at,email_status,email_last_error,email_claimed_at,email_next_attempt_at';
const campaignFields =
  'id,organization_id,slug,title,welcome,visual_key,accent,student_questions,company_questions,is_published,listing_status,venue,event_date,start_time,time_note,starts_at,ends_at,timezone,cover_url,brand_color,host_mark,role_style,registration_open,program,sponsors';
function imageBytes(raw: unknown) {
  if (typeof raw !== 'string' || raw.length > 11_300_000)
    throw new Error('Choose a photo smaller than 8 MB.');
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(raw);
  if (!m) throw new Error('Choose a JPG, PNG or WebP picture.');
  const bytes = toByteArray(m[2]),
    type = m[1];
  const valid =
    type === 'jpeg'
      ? bytes[0] === 255 && bytes[1] === 216
      : type === 'png'
        ? bytes[0] === 137 && bytes[1] === 80
        : String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP';
  if (!valid || bytes.length > 8 * 1024 * 1024)
    throw new Error('Choose a valid picture smaller than 8 MB.');
  return { bytes, type };
}
export function liveReference(uid: string): EventReference {
  return {
    async request(event, action, args) {
      const db = client();
      const scoped = () => {
        if (!event) throw new Error('Open an event first.');
        return event;
      };
      const shared = async (token: string) => {
        if (!TOKEN_RE.test(token)) throw new Error('That contact code is invalid.');
        const card = check(await db.rpc('get_event_card', { p_token: token })) as Record<
          string,
          unknown
        > | null;
        if (card?.status === 'ok' && card.event_slug !== scoped().slug)
          throw new Error('Open the event where you met this person.');
        return card;
      };
      const reg = async () =>
        check(
          await db
            .from('event_registrations')
            .select(registrationFields)
            .eq('user_id', uid)
            .eq('campaign_id', scoped().id)
            .maybeSingle(),
        );
      switch (action) {
        case 'listed':
          return check(
            await db
              .from('event_campaigns')
              .select(campaignFields)
              .eq('is_published', true)
              .eq('listing_status', 'listed')
              .or('event_date.is.null,event_date.gte.' + todayIn('America/Curacao'))
              .order('event_date', { ascending: true, nullsFirst: false }),
          );
        case 'mine':
          return check(
            await db
              .from('event_registrations')
              .select(`id,campaign_id,event_campaigns(${campaignFields})`)
              .eq('user_id', uid),
          );
        case 'hosted': {
          const memberships = check(
            await db
              .from('organization_memberships')
              .select('organization_id')
              .eq('user_id', uid)
              .eq('is_active', true)
              .in('role', ['owner', 'admin', 'manager']),
          );
          const ids = (memberships || []).map((m) => m.organization_id);
          return ids.length
            ? check(
                await db
                  .from('event_campaigns')
                  .select(campaignFields)
                  .in('organization_id', ids)
                  .order('created_at', { ascending: false }),
              )
            : [];
        }
        case 'connections':
          return check(await db.rpc('my_event_connections'));
        case 'sharedCard':
          return shared(String(args.token));
        case 'connect': {
          const token = String(args.token);
          if ((await shared(token))?.status !== 'ok')
            throw new Error('This contact is unavailable.');
          return check(
            await db.rpc('save_event_connection', {
              p_token: token,
              p_method: args.method === 'link' ? 'link' : 'scan',
            }),
          );
        }
        case 'journey': {
          const track = args.track;
          if (track !== 'seeker' && track !== 'business') throw new Error('Unknown journey.');
          const progress = check(
            await db
              .from('event_journey_progress')
              .select('started_at,dismissed_at,prompt_seen_at,completed_at,last_step')
              .eq('user_id', uid)
              .eq('track', track)
              .maybeSingle(),
          );
          if (track === 'seeker') {
            const [p, exports] = await Promise.all([
              db
                .from('user_profiles')
                .select(
                  'name,title,cv_imported_at,experiences,education,skills,still_studying,professional_stage,is_public,certified',
                )
                .eq('user_id', uid)
                .maybeSingle(),
              db
                .from('resume_exports')
                .select('id', { count: 'exact', head: true })
                .eq('user_id', uid),
            ]);
            const person = check(p);
            if (exports.error) throw new Error(exports.error.message);
            const student =
              !!person?.still_studying || /student/i.test(person?.professional_stage || '');
            const has = (v: unknown) => Array.isArray(v) && v.length > 0;
            return {
              progress,
              facts: {
                hasBasics: !!person?.cv_imported_at || !!(person?.name && person?.title),
                isStudent: student,
                hasEvidence: student
                  ? has(person?.education) || has(person?.skills)
                  : has(person?.experiences),
                hasExport: !!exports.count,
                isPublic: !!person?.is_public,
                certified: !!person?.certified,
              },
            };
          }
          const [conns, m] = await Promise.all([
            db.rpc('my_event_connections'),
            db
              .from('organization_memberships')
              .select('organization_id')
              .eq('user_id', uid)
              .eq('is_active', true)
              .limit(1)
              .maybeSingle(),
          ]);
          const org = check(m)?.organization_id,
            connections = (check(conns) || []).length;
          const counts = org
            ? await Promise.all([
                db
                  .from('job_listings_v2')
                  .select('id', { count: 'exact', head: true })
                  .eq('organization_id', org),
                db
                  .from('job_applications_v2')
                  .select('id', { count: 'exact', head: true })
                  .eq('organization_id', org),
              ])
            : [];
          if (counts.some((r) => r.error)) throw new Error('Hiring progress is unavailable.');
          return {
            progress,
            facts: {
              connections,
              hasCompany: !!org,
              jobs: counts[0]?.count || 0,
              applicants: counts[1]?.count || 0,
            },
          };
        }
        case 'markJourney': {
          if (!['seeker', 'business'].includes(args.track)) throw new Error('Unknown journey.');
          const patch = Object.fromEntries(
            Object.entries(args.patch || {}).filter(
              ([k, v]) =>
                ['prompt_seen_at', 'dismissed_at', 'started_at', 'last_step'].includes(k) &&
                (typeof v === 'string' || typeof v === 'number' || v === null),
            ),
          );
          return check(
            await db
              .from('event_journey_progress')
              .upsert(
                { user_id: uid, track: args.track, ...patch },
                { onConflict: 'user_id,track' },
              ),
          );
        }
        case 'event':
          return check(
            await db
              .from('event_campaigns')
              .select(campaignFields)
              .eq('id', scoped().id)
              .eq('is_published', true)
              .single(),
          );
        case 'host':
          return check(await db.rpc('get_event_host_name', { p_slug: scoped().slug }));
        case 'ticket':
          return reg();
        case 'card':
          return check(
            await db
              .from('event_contact_cards')
              .select(cardFields)
              .eq('campaign_id', scoped().id)
              .eq('user_id', uid)
              .maybeSingle(),
          );
        case 'latest':
          return check(
            await db
              .from('event_contact_cards')
              .select(cardFields)
              .eq('user_id', uid)
              .order('updated_at', { ascending: false })
              .limit(1)
              .maybeSingle(),
          );
        case 'campaignIds':
          return (
            check(await db.from('event_registrations').select('campaign_id').eq('user_id', uid)) ||
            []
          ).map((r) => r.campaign_id);
        case 'design': {
          const d = args.design as CardDesign;
          if (
            !d ||
            typeof d.headline !== 'string' ||
            d.headline.length > 80 ||
            typeof args.id !== 'string'
          )
            throw new Error('Check your contact details.');
          if (
            d.photo_url &&
            !d.photo_url.startsWith(
              projectUrl + '/storage/v1/object/public/user-uploads/profile-images/' + uid + '/',
            )
          )
            throw new Error('Choose one of your own portraits.');
          return check(
            await db.rpc('save_event_card', {
              p_campaign_id: args.id,
              p_headline: d.headline,
              p_phone: d.phone,
              p_photo_url: d.photo_url,
              p_share_phone: d.share_phone,
              p_share_email: d.share_email,
              p_share_org: d.share_org,
              p_share_photo: d.share_photo,
              p_is_shared: d.is_shared,
            } as any),
          );
        }
        case 'join':
          return check(
            await db.rpc('register_for_event', {
              p_slug: scoped().slug,
              p_role: args.role,
              p_first_name: args.first,
              p_last_name: args.last,
              p_organization_name: args.org || '',
              p_answers: (args.answers || {}) as Json,
            }),
          );
        case 'mail': {
          const own = await reg();
          if (!own || own.id !== args.id) throw new Error('Your registration is unavailable.');
          return check(
            await db.functions.invoke('send-event-pass', {
              body: { registration_id: own.id, origin: 'https://lansa.online' },
            }),
          );
        }
        case 'portrait': {
          const { bytes, type } = imageBytes(args.uri);
          const path =
            'profile-images/' +
            uid +
            '/event-' +
            Date.now().toString(36) +
            '-' +
            Math.random().toString(36).slice(2) +
            '.' +
            type;
          check(
            await db.storage
              .from('user-uploads')
              .upload(path, bytes, { contentType: 'image/' + type, upsert: false }),
          );
          return db.storage.from('user-uploads').getPublicUrl(path).data.publicUrl;
        }
        default:
          throw new Error('This event action is unavailable.');
      }
    },
  };
}
function rehearsalCampaign(e: Campaign) {
  return {
    id: e.id,
    slug: e.slug,
    title: e.title,
    venue: 'University of Curaçao',
    event_date: '2027-01-15',
    time_note: null,
    timezone: 'America/Curacao',
    is_published: true,
    listing_status: 'listed',
    registration_open: true,
    role_style: 'individual_organization',
    visual_key: 'plain',
    accent: 'orange',
    host_mark: 'uoc_konekta',
    welcome: 'Meet the people building what’s next in Curaçao.',
    student_questions: e.studentQuestions,
    company_questions: e.companyQuestions,
  };
}
function rehearsalContact(c: Contact) {
  const [first_name, ...family] = c.name.split(' ');
  return {
    connection_id: c.token,
    first_name,
    last_name: family.join(' '),
    headline: c.headline,
    organization_name: c.org,
    guest_role: 'student',
    phone: c.phone || null,
    email: c.email || null,
    photo_url: c.photo || null,
    event_title: c.event,
    event_slug: c.slug,
    share_token: c.token,
    connected: c.connected,
    created_at: c.createdAt,
  };
}
const stored = new WeakMap<Events, EventReference>();
export function rehearsalReference(service: Events): EventReference {
  const previous = stored.get(service);
  if (previous) return previous;
  let design: CardDesign | null = null;
  let guestRole: 'company' | 'student' = 'student';
  const reference: EventReference = {
    async request(activeEvent, action, args) {
      const e = activeEvent || sampleEvent;
      const t = await service.ticket(e);
      switch (action) {
        case 'mine':
          return t ? [{ id: t.id, campaign_id: e.id, event_campaigns: rehearsalCampaign(e) }] : [];
        case 'listed':
          return [rehearsalCampaign(sampleEvent)];
        case 'hosted':
          return [];
        case 'connections':
          return (await service.contacts()).map(rehearsalContact);
        case 'sharedCard': {
          if (!t) return { status: 'not_registered', event_slug: e.slug, event_title: e.title };
          if (args.token === ownSampleToken) return { status: 'self' };
          try {
            return { ...rehearsalContact(await service.preview(e, args.token)), status: 'ok' };
          } catch {
            return { status: 'not_found' };
          }
        }
        case 'connect': {
          const previous = await service.preview(e, args.token);
          await service.connect(e, args.token, args.method === 'link' ? 'link' : 'scan');
          return { status: previous.connected ? 'already' : 'created' };
        }
        case 'journey':
          return {
            progress: null,
            facts:
              args.track === 'business'
                ? {
                    connections: (await service.contacts()).length,
                    hasCompany: true,
                    jobs: 2,
                    applicants: 0,
                  }
                : {
                    hasBasics: true,
                    isStudent: true,
                    hasEvidence: true,
                    hasExport: false,
                    isPublic: false,
                    certified: false,
                  },
          };
        case 'markJourney':
          return null;
        case 'event':
          return rehearsalCampaign(e);
        case 'host':
          return 'University of Curaçao and Konektá';
        case 'ticket':
          return t
            ? {
                id: t.id,
                first_name: t.first,
                last_name: t.last,
                organization_name: t.org,
                guest_role: guestRole,
                pass_code: t.code,
                checked_in_at: null,
                email_status: 'demo',
              }
            : null;
        case 'latest':
        case 'card': {
          if (!t || !design) return null;
          const c = await service.card(t);
          return { ...design, share_token: c?.token, email: 'kiara@example.test' };
        }
        case 'campaignIds':
          return t ? [e.id] : [];
        case 'join': {
          guestRole = args.role;
          await service.join(e, args as RSVP);
          const n = await service.ticket(e);
          return { registration_id: n!.id, created: !t };
        }
        case 'design': {
          if (!t) throw new Error('Register first.');
          design = args.design;
          await service.sharing(e, t, !!design?.is_shared);
          return true;
        }
        case 'mail':
          return { status: 'demo' };
        case 'portrait':
          imageBytes(args.uri);
          return args.uri;
        default:
          throw new Error('This action is unavailable in the rehearsal.');
      }
    },
  };
  stored.set(service, reference);
  return reference;
}
