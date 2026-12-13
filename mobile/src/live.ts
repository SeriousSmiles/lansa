import { liveProduct } from './liveProduct';
import { client } from './client';
import {
  canReview,
  canViewApplicants,
  type Account,
  type Application,
  type Direction,
  type Job,
  type Organization,
  type Person,
  type Repository,
} from './model';
import type { Database } from '../../src/integrations/supabase/types';

const jobFields =
  'id,title,description,location,job_type,is_active,skills_required,image_url,created_by,organization_id,organizations(id,name,logo_url),companies(name,logo_url)' as const;
type JobRecord = Pick<
  Database['public']['Tables']['job_listings_v2']['Row'],
  | 'id'
  | 'title'
  | 'description'
  | 'location'
  | 'job_type'
  | 'is_active'
  | 'skills_required'
  | 'image_url'
  | 'created_by'
  | 'organization_id'
> & {
  organizations?: { name: string; logo_url: string | null } | null;
  companies?: { name: string; logo_url: string | null } | null;
};
type PersonRecord = {
  user_id: string;
  name?: string | null;
  title?: string | null;
  location?: string | null;
  about_text?: string | null;
  skills?: unknown;
  profile_image?: string | null;
};
function person(row: PersonRecord): Person {
  return {
    id: row.user_id,
    name: row.name || 'LANSA member',
    title: row.title || '',
    location: row.location || '',
    about: row.about_text || '',
    photo: row.profile_image,
    skills: Array.isArray(row.skills)
      ? row.skills.flatMap((s: unknown) =>
          typeof s === 'string'
            ? [s]
            : s && typeof s === 'object' && 'name' in s && typeof s.name === 'string'
              ? [s.name]
              : [],
        )
      : [],
  };
}
function job(row: JobRecord): Job {
  const company = row.organizations ?? row.companies;
  return {
    id: row.id,
    title: row.title,
    description: row.description || '',
    company: company?.name || 'Employer',
    companyLogo: company?.logo_url,
    location: row.location || '',
    kind: (row.job_type || '').replaceAll('_', '-'),
    skills: Array.isArray(row.skills_required)
      ? row.skills_required.filter((skill): skill is string => typeof skill === 'string')
      : [],
    active: row.is_active,
    createdBy: row.created_by,
    orgId: row.organization_id,
    image: row.image_url,
  };
}
type RowResult<T> = { data: T | null; error: { message: string } | null };
function rows<T>(r: RowResult<T[]>): T[] {
  if (r.error) throw new Error(r.error.message);
  return r.data || [];
}
function one<T>(r: RowResult<T>): NonNullable<T> {
  if (r.error || !r.data)
    throw new Error(r.error?.message || 'This item is no longer available. Refresh and try again.');
  return r.data;
}

export class NeedsOnboarding extends Error {}

export async function loadAccount(userId: string): Promise<Account> {
  const db = client();
  const [role, profile, memberships] = await Promise.all([
    db
      .from('user_answers')
      .select('user_type,career_path_onboarding_completed')
      .eq('user_id', userId)
      .maybeSingle(),
    db
      .from('user_profiles')
      .select('user_id,name,title,about_text,location,skills,profile_image,onboarding_completed')
      .eq('user_id', userId)
      .maybeSingle(),
    db
      .from('organization_memberships')
      .select('role,organization_id,organizations(id,name,logo_url)')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('organization_id'),
  ]);
  if (role.error || profile.error) throw new Error(role.error?.message || profile.error?.message);
  if (
    !profile.data ||
    !role.data ||
    (!profile.data.onboarding_completed && !role.data.career_path_onboarding_completed)
  )
    throw new NeedsOnboarding(
      'Finish setting up your account on LANSA web, then return and try again.',
    );
  if (role.data.user_type !== 'employer' && role.data.user_type !== 'job_seeker')
    throw new Error(
      'This preview supports seeker and employer accounts. Open LANSA web to use this account.',
    );
  const orgs: Organization[] =
    role.data.user_type === 'employer'
      ? rows(memberships).flatMap((m) =>
          m.organizations
            ? [
                {
                  id: m.organization_id,
                  name: m.organizations.name,
                  role: m.role,
                  logo: m.organizations.logo_url,
                },
              ]
            : [],
        )
      : [];
  return {
    role: role.data.user_type === 'employer' ? 'employer' : 'seeker',
    person: person(profile.data),
    memberships: orgs,
    org: orgs[0],
  };
}

export function liveRepository(account: Account): Repository {
  const db = client(),
    uid = account.person.id,
    org = account.org;
  function requireOrg() {
    if (account.role !== 'employer' || !org) throw new Error('Choose an active company first.');
    return org;
  }
  function requireSeeker() {
    if (account.role !== 'seeker') throw new Error('This action requires a seeker account.');
  }
  const ownApplication = (
    r: {
      id: string;
      job_id: string;
      status: Application['status'];
      created_at: string;
      cover_note: string | null;
    },
    title: string,
    company: string,
    applicant: Person,
  ): Application => ({
    id: r.id,
    jobId: r.job_id,
    title,
    company,
    applicant,
    status: r.status,
    note: r.cover_note || '',
    date: r.created_at,
  });
  const repo: Repository = {
    account,
    isDemo: false,
    product: liveProduct(
      account,
      () => repo.getCompanyJobs(),
      async () =>
        person(
          one(
            await db
              .from('user_profiles')
              .select('user_id,name,title,about_text,location,skills,profile_image')
              .eq('user_id', uid)
              .single(),
          ),
        ),
    ),
    async getJobs() {
      requireSeeker();
      const [feed, historyResult, appsResult] = await Promise.all([
        db.functions.invoke<{ jobs: JobRecord[] }>('fetch-job-feed', {
          body: { page: 1, limit: 100 },
        }),
        db
          .from('swipes')
          .select('id,job_listing_id,direction,created_at')
          .eq('swiper_user_id', uid)
          .eq('context', 'job')
          .order('created_at', { ascending: false }),
        db
          .from('job_applications_v2')
          .select(
            'id,job_id,status,cover_note,created_at,job_listings_v2(id,title,organizations(name),companies(name))',
          )
          .eq('applicant_user_id', uid)
          .order('created_at', { ascending: false }),
      ]);
      if (feed.error || !Array.isArray(feed.data?.jobs))
        throw new Error('LANSA could not load your opportunities. Pull down to try again.');
      const history = rows(historyResult).flatMap((r) =>
        r.job_listing_id && (r.direction === 'left' || r.direction === 'right')
          ? [
              {
                id: r.id,
                jobId: r.job_listing_id,
                direction: r.direction as Direction,
                date: r.created_at,
              },
            ]
          : [],
      );
      const savedIds = history.filter((h) => h.direction === 'right').map((h) => h.jobId);
      const saved = savedIds.length
        ? rows(await db.from('job_listings_v2').select(jobFields).in('id', savedIds)).map(job)
        : [];
      const apps = rows(appsResult).map((r) =>
        ownApplication(
          r,
          r.job_listings_v2?.title || 'Vacancy',
          r.job_listings_v2?.organizations?.name ||
            r.job_listings_v2?.companies?.name ||
            'Employer',
          account.person,
        ),
      );
      return {
        jobs: feed.data!.jobs.map(job),
        history,
        applications: apps,
        saved: saved.sort((a, b) => savedIds.indexOf(a.id) - savedIds.indexOf(b.id)),
      };
    },
    async getCompanyJobs() {
      const active = requireOrg();
      return rows(
        await db
          .from('job_listings_v2')
          .select(jobFields)
          .eq('organization_id', active.id)
          .order('posted_at', { ascending: false }),
      ).map(job);
    },
    async getApplicants(vacancy) {
      if (!canViewApplicants(account) || vacancy.orgId !== requireOrg().id)
        throw new Error('Your company role cannot view these applications.');
      const result = await db
        .from('job_applications_v2')
        .select(
          'id,job_id,status,cover_note,created_at,applicant_user_id,user_profiles!job_applications_v2_applicant_user_id_fkey(user_id,name,title,about_text,location,skills,profile_image)',
        )
        .eq('job_id', vacancy.id)
        .order('created_at', { ascending: false });
      return rows(result).map((r) =>
        ownApplication(
          r,
          vacancy.title,
          vacancy.company,
          person(r.user_profiles || { user_id: r.applicant_user_id }),
        ),
      );
    },
    async getCandidates() {
      requireOrg();
      return rows(
        await db.rpc('discover_candidates', {
          p_context: 'employee',
          p_skills: undefined,
          p_limit: 24,
          p_certified_only: true,
        }),
      )
        .filter((p) => p.user_id !== uid)
        .map(person);
    },
    async saveJob(vacancy, direction) {
      requireSeeker();
      if (!vacancy.createdBy)
        throw new Error('This vacancy has no hiring contact yet. You can still view its details.');
      const value = {
        swiper_user_id: uid,
        target_user_id: vacancy.createdBy,
        direction,
        context: 'job' as const,
        job_listing_id: vacancy.id,
      };
      const { error } = await db.from('swipes').insert(value);
      if (!error) return;
      if (error.code !== '23505') throw new Error(error.message);
      one(
        await db
          .from('swipes')
          .update({ direction, created_at: new Date().toISOString() })
          .eq('swiper_user_id', uid)
          .eq('context', 'job')
          .eq('job_listing_id', vacancy.id)
          .select('id')
          .single(),
      );
    },
    async removeSave(jobId) {
      requireSeeker();
      const { error } = await db
        .from('swipes')
        .delete()
        .eq('swiper_user_id', uid)
        .eq('job_listing_id', jobId)
        .eq('context', 'job');
      if (error) throw new Error(error.message);
    },
    async apply(vacancy, note) {
      requireSeeker();
      const { error, data } = await db.functions.invoke('apply-for-job-v2', {
        body: { job_id: vacancy.id, cover_note: note.trim() || undefined },
      });
      if (error) {
        const payload = await error.context
          ?.clone?.()
          .json()
          .catch(() => null);
        if (payload?.code === 'ALREADY_APPLIED') return;
        throw new Error(
          payload?.error ||
            'Application could not be confirmed. Refresh your applications before retrying.',
        );
      }
      if (!data?.success) throw new Error('LANSA did not confirm this application.');
    },
    async review(row, status) {
      if (!canReview(account)) throw new Error('Your role cannot review applications.');
      one(
        await db
          .from('job_listings_v2')
          .select('id')
          .eq('id', row.jobId)
          .eq('organization_id', requireOrg().id)
          .single(),
      );
      one(
        await db
          .from('job_applications_v2')
          .update({ status, updated_at: new Date().toISOString() })
          .eq('id', row.id)
          .eq('job_id', row.jobId)
          .eq('status', 'pending')
          .select('id')
          .single(),
      );
    },
    async decide(candidate, direction) {
      requireOrg();
      if (candidate.id === uid) throw new Error('Choose another profile.');
      const insert = await db
        .from('swipes')
        .insert({
          swiper_user_id: uid,
          target_user_id: candidate.id,
          context: 'employee',
          direction,
        })
        .select('id')
        .single();
      const row =
        insert.error?.code === '23505'
          ? one(
              await db
                .from('swipes')
                .select('id')
                .eq('swiper_user_id', uid)
                .eq('target_user_id', candidate.id)
                .eq('context', 'employee')
                .eq('direction', direction)
                .is('job_listing_id', null)
                .limit(1)
                .single(),
            )
          : one(insert);
      if (direction === 'left') return { id: row.id, match: false };
      const matches = await db
        .from('matches')
        .select('id')
        .eq('context', 'employee')
        .or(
          'and(user_a.eq.' +
            uid +
            ',user_b.eq.' +
            candidate.id +
            '),and(user_a.eq.' +
            candidate.id +
            ',user_b.eq.' +
            uid +
            ')',
        )
        .limit(1);
      return { id: row.id, match: !!matches.data?.length };
    },
    async undoPass(id) {
      requireOrg();
      one(
        await db
          .from('swipes')
          .delete()
          .eq('id', id)
          .eq('swiper_user_id', uid)
          .eq('context', 'employee')
          .eq('direction', 'left')
          .select('id')
          .single(),
      );
    },
    async getInbox() {
      const threads = rows(
        await db
          .from('chat_threads')
          .select('id,participant_ids,thread_status,last_message_at')
          .contains('participant_ids', [uid])
          .order('last_message_at', { ascending: false, nullsFirst: false }),
      );
      const others = [
        ...new Set(threads.flatMap((t) => t.participant_ids.filter((p) => p !== uid))),
      ];
      const people = others.length
        ? rows(
            await db
              .from('chat_participants_view')
              .select('user_id,name,title,profile_image,organization_name,organization_logo')
              .in('user_id', others),
          )
        : [];
      return threads.map((t) => {
        const p = people.find((v) => v.user_id === t.participant_ids.find((id) => id !== uid));
        return {
          id: t.id,
          name: p?.organization_name || p?.name || 'LANSA member',
          subtitle: p?.title || 'Conversation',
          photo: p?.organization_logo || p?.profile_image,
          active: t.thread_status === 'active',
        };
      });
    },
    async getMessages(threadId) {
      const result = await db
        .from('chat_messages')
        .select('id,sender_id,body,created_at')
        .eq('thread_id', threadId)
        .order('created_at', { ascending: false })
        .limit(100);
      return rows(result)
        .reverse()
        .map((m) => ({ id: m.id, mine: m.sender_id === uid, body: m.body, date: m.created_at }));
    },
    async send(threadId, body) {
      const thread = one<{ id: string; thread_status: string }>(
        await db
          .from('chat_threads')
          .select('id,thread_status')
          .eq('id', threadId)
          .contains('participant_ids', [uid])
          .single(),
      );
      if (thread.thread_status !== 'active') throw new Error('This conversation is read-only.');
      one(
        await db
          .from('chat_messages')
          .insert({
            thread_id: threadId,
            sender_id: uid,
            body: body.trim(),
            sender_display_name: account.person.name,
            sender_org_id: org?.id || null,
          })
          .select('id')
          .single(),
      );
      // The message is already committed. A failure to bump the inbox order must not cause a duplicate send.
      await db
        .from('chat_threads')
        .update({ last_message_at: new Date().toISOString() })
        .eq('id', threadId)
        .contains('participant_ids', [uid]);
    },
  };
  return repo;
}
