import { supabase } from '@/integrations/supabase/client';
import { FunctionsHttpError } from '@supabase/supabase-js';
import type { Answers, EventCampaign, GuestRole } from './eventModel';

const COLS = 'id, organization_id, slug, title, welcome, visual_key, accent, student_questions, company_questions, is_published, listing_status';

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

export type MyRegistration = { id: string; pass_code: string; first_name: string; last_name: string; guest_role: GuestRole; organization_name: string | null; checked_in_at: string | null; email_status: string; email_last_error: string | null };

export async function fetchMyRegistration(campaignId: string, userId: string): Promise<MyRegistration | null> {
  const { data, error } = await supabase.from('event_registrations')
    .select('id, pass_code, first_name, last_name, guest_role, organization_name, checked_in_at, email_status, email_last_error')
    .eq('campaign_id', campaignId).eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data as MyRegistration | null;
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
  const { data: { user } } = await supabase.auth.getUser();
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

export async function fetchRegistrations(campaignId: string) {
  const { data, error } = await supabase.from('event_registrations')
    .select('id, first_name, last_name, guest_role, organization_name, answers, checked_in_at, email_status, created_at')
    .eq('campaign_id', campaignId).order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}
