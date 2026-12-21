import { supabase } from '@/integrations/supabase/client';
import { getSessionUser } from "@/lib/auth/sessionUser";
import { FunctionsHttpError } from '@supabase/supabase-js';
import { todayIn } from './contactCard';
import type { Answers, EventCampaign, GuestRole } from './eventModel';

const COLS = 'id, organization_id, slug, title, welcome, visual_key, accent, student_questions, company_questions, is_published, listing_status, venue, event_date, start_time, time_note, starts_at, ends_at, timezone, cover_url, brand_color, registration_open, role_style, host_mark, program, sponsors';

export async function fetchCampaignBySlug(slug: string): Promise<EventCampaign | null> {
  const { data, error } = await supabase.from('event_campaigns').select(COLS).eq('slug', slug).maybeSingle();
  if (error) throw error;
  return (data as unknown as EventCampaign) ?? null;
}

/** Host name for a live event; readable without signing in via a name-only RPC. */
export async function fetchHostName(slug: string): Promise<string | null> {
  const { data } = await supabase.rpc('get_event_host_name' as any, { p_slug: slug });
  return (data as string) ?? null;
}

export type MyRegistration = { id: string; pass_code: string; first_name: string; last_name: string; guest_role: GuestRole; organization_name: string | null; checked_in_at: string | null; email_status: string; email_last_error: string | null; email_claimed_at?: string | null; email_next_attempt_at?: string | null };

export async function fetchMyRegistration(campaignId: string, userId: string): Promise<MyRegistration | null> {
  const { data, error } = await supabase.from('event_registrations')
    .select('id, pass_code, first_name, last_name, guest_role, organization_name, checked_in_at, email_status, email_last_error, email_claimed_at, email_next_attempt_at')
    .eq('campaign_id', campaignId).eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data as MyRegistration | null;
}

/** The signed-in person's most recent RSVP (own rows only), used to shape account setup after an event. */
export async function fetchMyLatestRsvp(userId: string): Promise<{ guest_role: GuestRole; organization_name: string | null; first_name: string | null; last_name: string | null } | null> {
  const { data, error } = await supabase.from('event_registrations')
    .select('guest_role, organization_name, first_name, last_name').eq('user_id', userId).order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (error) throw error;
  return data as any;
}

export async function registerForEvent(input: { slug: string; role: GuestRole; first: string; last: string; org: string; answers: Answers }) {
  const { data, error } = await supabase.rpc('register_for_event', {
    p_slug: input.slug, p_role: input.role, p_first_name: input.first, p_last_name: input.last,
    p_organization_name: input.role === 'company' ? input.org : null, p_answers: input.answers as any,
  });
  if (error) throw new Error(error.message);
  return data as { registration_id: string; created: boolean };
}

export async function sendPassEmail(registrationId: string): Promise<{ status: string; error?: string }> {
  const { data, error } = await supabase.functions.invoke('send-event-pass', { body: { registration_id: registrationId, origin: window.location.origin } });
  if (error) {
    let body: any = null;
    if (error instanceof FunctionsHttpError) { try { body = await error.context.json(); } catch { /* ignore */ } }
    return { status: body?.status || 'failed', error: body?.error || 'We could not send the email.' };
  }
  return data;
}

export async function checkIn(campaignId: string, code: string) {
  const { data, error } = await supabase.rpc('event_check_in', { p_campaign_id: campaignId, p_code: code });
  if (error) throw new Error(error.message);
  return data as { status: 'checked_in' | 'already' | 'not_found'; first_name?: string; last_name?: string; guest_role?: GuestRole; organization_name?: string | null; checked_in_at?: string };
}

/** Events the signed-in user can organise (owner/admin/manager of the host org). */
export async function fetchOrganizerEvents(): Promise<(EventCampaign & { organizations: { name: string } | null })[]> {
  const { data: { user } } = await getSessionUser();
  if (!user) return [];
  const { data: mem } = await supabase.from('organization_memberships').select('organization_id')
    .eq('user_id', user.id).eq('is_active', true).in('role', ['owner', 'admin', 'manager']);
  const ids = (mem || []).map((m) => m.organization_id);
  if (!ids.length) return [];
  const { data, error } = await supabase.from('event_campaigns').select(`${COLS}, organizations(name)`).in('organization_id', ids).order('created_at', { ascending: false });
  if (error) throw error;
  return data as any;
}

export async function fetchOrganizerEvent(id: string): Promise<EventCampaign | null> {
  const { data, error } = await supabase.from('event_campaigns').select(COLS).eq('id', id).maybeSingle();
  if (error) throw error;
  return data as unknown as EventCampaign | null;
}

export async function updateEvent(id: string, patch: Partial<EventCampaign>) {
  const { slug: _s, organization_id: _o, id: _i, ...rest } = patch as any;
  const { error } = await supabase.from('event_campaigns').update(rest).eq('id', id);
  if (error) throw new Error(error.message);
}

/** Short private server-side draft for cross-device resume; only the confirmed same-email account can claim it. */
export async function saveRsvpDraft(slug: string, email: string, d: { first: string; last: string; role: GuestRole | null; org: string; answers: Answers }) {
  const { data, error } = await supabase.rpc('save_event_rsvp_draft' as any, { p_slug: slug, p_email: email, p_payload: d });
  if (error) throw new Error(error.message);
  return data as unknown as string;
}
export async function claimRsvpDraft(id: string) {
  const { data, error } = await supabase.rpc('claim_event_rsvp_draft' as any, { p_draft: id });
  if (error) return null;
  return (data as any) ?? null;
}
export async function discardRsvpDraft(id: string) { await supabase.rpc('discard_event_rsvp_draft' as any, { p_draft: id }); }
export async function requeuePassEmail(registrationId: string) {
  const { error } = await supabase.rpc('event_requeue_pass_email' as any, { p_registration: registrationId });
  if (error) throw new Error(error.message);
}

export async function fetchRegistrations(campaignId: string) {
  const { data, error } = await supabase.from('event_registrations')
    .select('id, first_name, last_name, guest_role, organization_name, answers, checked_in_at, email_status, email_attempts, email_next_attempt_at, created_at')
    .eq('campaign_id', campaignId).order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

// ---- Contact cards, connections, discovery and reports ----

export type MyCard = { id: string; share_token: string; headline: string | null; phone: string | null; email: string | null; photo_url: string | null;
  share_phone: boolean; share_email: boolean; share_org: boolean; share_photo: boolean; is_shared: boolean };

export async function fetchMyCard(registrationId: string): Promise<MyCard | null> {
  const { data, error } = await supabase.from('event_contact_cards' as any)
    .select('id, share_token, headline, phone, email, photo_url, share_phone, share_email, share_org, share_photo, is_shared')
    .eq('registration_id', registrationId).maybeSingle();
  if (error) throw error;
  return (data as any) ?? null;
}

/** The signed-in user's most recently updated card on any event, used to reuse one design across events. */
export async function fetchLatestCard(userId: string): Promise<MyCard | null> {
  const { data, error } = await supabase.from('event_contact_cards' as any)
    .select('id, share_token, headline, phone, email, photo_url, share_phone, share_email, share_org, share_photo, is_shared')
    .eq('user_id', userId).order('updated_at', { ascending: false }).limit(1).maybeSingle();
  if (error) throw error;
  return (data as any) ?? null;
}

/** Campaign IDs of every event the signed-in user is registered for. */
export async function fetchMyCampaignIds(userId: string): Promise<string[]> {
  const { data, error } = await supabase.from('event_registrations').select('campaign_id').eq('user_id', userId);
  if (error) throw error;
  return (data || []).map((r: any) => r.campaign_id);
}

export async function saveMyCard(campaignId: string, c: { headline: string; phone: string | null; photo_url: string | null; share_phone: boolean; share_email: boolean; share_org: boolean; share_photo: boolean; is_shared: boolean }) {
  const { data, error } = await supabase.rpc('save_event_card' as any, {
    p_campaign_id: campaignId, p_headline: c.headline, p_phone: c.phone, p_photo_url: c.photo_url,
    p_share_phone: c.share_phone, p_share_email: c.share_email, p_share_org: c.share_org, p_share_photo: c.share_photo, p_is_shared: c.is_shared,
  });
  if (error) throw new Error(error.message);
  return data as { id: string; share_token: string };
}

export type SharedCard = { status: 'ok' | 'self' | 'not_found' | 'not_registered'; connected?: boolean; event_title?: string; event_slug?: string; first_name?: string; last_name?: string;
  guest_role?: GuestRole; organization_name?: string | null; headline?: string | null; phone?: string | null; email?: string | null; photo_url?: string | null; share_token?: string };

export async function fetchSharedCard(token: string): Promise<SharedCard> {
  const { data, error } = await supabase.rpc('get_event_card' as any, { p_token: token });
  if (error) throw new Error(error.message);
  return data as SharedCard;
}

export async function saveConnection(token: string, method: 'scan' | 'link') {
  const { data, error } = await supabase.rpc('save_event_connection' as any, { p_token: token, p_method: method });
  if (error) throw new Error(error.message);
  return data as { status: 'created' | 'already' | 'self' | 'not_found' | 'not_registered' };
}

export type Connection = { connection_id: string; created_at: string; event_title: string; event_slug: string; first_name: string; last_name: string; guest_role: GuestRole;
  organization_name: string | null; headline: string | null; phone: string | null; email: string | null; photo_url: string | null; share_token: string | null };

export async function fetchConnections(): Promise<Connection[]> {
  const { data, error } = await supabase.rpc('my_event_connections' as any);
  if (error) throw new Error(error.message);
  return (data as any) || [];
}

export type EventReport = { rsvps: number; checkins: number; student_rsvps: number; company_rsvps: number; student_checkins: number; company_checkins: number; cards_shared: number; connections: number; connections_after_checkin?: number; ends_at?: string | null };
export async function fetchEventReport(campaignId: string): Promise<EventReport> {
  const { data, error } = await supabase.rpc('event_report' as any, { p_campaign_id: campaignId });
  if (error) throw new Error(error.message);
  return data as EventReport;
}

/** Published, listed events that have not ended yet (or have no date yet). */
export async function fetchListedEvents(): Promise<EventCampaign[]> {
  const { data, error } = await supabase.from('event_campaigns').select(COLS)
    .eq('is_published', true).eq('listing_status', 'listed')
    .or(`event_date.is.null,event_date.gte.${todayIn('America/Curacao')}`)
    .order('event_date', { ascending: true, nullsFirst: false });
  if (error) throw error;
  return (data as any) || [];
}

/** Registrations of the signed-in user, with their event (for "My events"). */
export async function fetchMyEvents() {
  const { data: { user } } = await getSessionUser();
  if (!user) return [];
  const { data, error } = await supabase.from('event_registrations').select(`id, campaign_id, event_campaigns(${COLS})`).eq('user_id', user.id);
  if (error) throw error;
  return (data as any[]) || [];
}

export async function fetchOrganizerOrgs(): Promise<{ id: string; name: string }[]> {
  const { data: { user } } = await getSessionUser();
  if (!user) return [];
  const { data } = await supabase.from('organization_memberships').select('organization_id, organizations(id, name)')
    .eq('user_id', user.id).eq('is_active', true).in('role', ['owner', 'admin', 'manager']);
  return (data || []).map((m: any) => m.organizations).filter(Boolean);
}

export async function createEvent(input: { organization_id: string; slug: string; title: string; listing_status?: 'listed' | 'unlisted' }) {
  const { data: { user } } = await getSessionUser();
  if (!user) throw new Error('Sign in to create an event.');
  const { data, error } = await supabase.from('event_campaigns').insert({ ...input, created_by: user.id, is_published: false, listing_status: input.listing_status || 'unlisted' } as any).select('id').single();
  if (error) throw new Error(error.code === '23505' ? 'That link is already taken. Try another.' : error.message);
  return data as { id: string };
}

export async function uploadEventCover(campaignId: string, file: File) {
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `event-assets/${campaignId}/cover-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from('user-uploads').upload(path, file, { contentType: file.type });
  if (error) throw new Error(error.message);
  return supabase.storage.from('user-uploads').getPublicUrl(path).data.publicUrl;
}
