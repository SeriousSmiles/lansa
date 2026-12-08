
create or replace function public.admin_require() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin'::public.app_role) then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
end $$;
revoke execute on function public.admin_require() from public, anon;
grant execute on function public.admin_require() to authenticated, service_role;

-- Admin read access the admin screens already rely on
create policy "Admins read all segment emails" on public.segment_email_log for select to authenticated using (public.has_role(auth.uid(), 'admin'::public.app_role));
create policy "Admins read all member actions" on public.user_actions for select to authenticated using (public.has_role(auth.uid(), 'admin'::public.app_role));
create policy "Admins read all account answers" on public.user_answers for select to authenticated using (public.has_role(auth.uid(), 'admin'::public.app_role));
create policy "Admins read all certification status" on public.user_certifications for select to authenticated using (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Tighten existing helpers
create or replace function public.get_users_with_auth_data()
returns table(user_id uuid, last_sign_in_at timestamptz, email_confirmed_at timestamptz)
language sql security definer set search_path = public as $$
  select id, last_sign_in_at, email_confirmed_at from auth.users
  where public.has_role(auth.uid(), 'admin'::public.app_role);
$$;
revoke execute on function public.get_users_with_auth_data() from public, anon;
grant execute on function public.get_users_with_auth_data() to authenticated, service_role;

create or replace function public.log_admin_action(p_action text, p_target_user_id uuid default null, p_metadata jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin'::public.app_role) then return; end if;
  insert into public.admin_actions_log (admin_id, action, target_user_id, metadata)
  values (auth.uid(), p_action, p_target_user_id, p_metadata);
end $$;
revoke execute on function public.log_admin_action(text, uuid, jsonb) from public, anon;
grant execute on function public.log_admin_action(text, uuid, jsonb) to authenticated, service_role;

-- Daily segment snapshots
create table public.admin_segment_snapshots (
  snapshot_date date not null,
  user_type text not null,
  segment text not null,
  users integer not null,
  primary key (snapshot_date, user_type, segment)
);
grant all on public.admin_segment_snapshots to service_role;
alter table public.admin_segment_snapshots enable row level security;

create or replace function public.admin_capture_segment_snapshot() returns void
language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'America/Curacao')::date;
begin
  delete from public.admin_segment_snapshots where snapshot_date = d;
  insert into public.admin_segment_snapshots (snapshot_date, user_type, segment, users)
  select d, coalesce(a.user_type, 'not_set'), coalesce(p.color_admin::text, p.color_auto::text, 'unassigned'), count(*)
  from public.user_profiles p
  left join (select distinct on (user_id) user_id, user_type from public.user_answers order by user_id, updated_at desc nulls last) a on a.user_id = p.user_id
  group by 2, 3;
end $$;
revoke execute on function public.admin_capture_segment_snapshot() from public, anon, authenticated;

-- Overview (inner function is not callable from the app)
create or replace function public.admin_overview_data() returns jsonb
language sql stable security definer set search_path = public as $$
with u as (
  select au.id, au.created_at, au.email, au.last_sign_in_at, au.email_confirmed_at,
    (p.user_id is not null) as has_profile, p.name,
    coalesce(p.onboarding_completed, false) as onboarded,
    coalesce(p.visible_to_employers, false) as visible,
    coalesce(p.color_admin::text, p.color_auto::text, 'unassigned') as segment,
    coalesce(a.user_type, 'not_set') as user_type,
    greatest(p.last_active_at, au.last_sign_in_at) as last_seen,
    coalesce(c.lansa_certified, false) as certified,
    coalesce(c.lansa_certified and c.verified, false) as verified,
    c.certified_at
  from auth.users au
  left join public.user_profiles p on p.user_id = au.id
  left join (select distinct on (user_id) user_id, user_type from public.user_answers order by user_id, updated_at desc nulls last) a on a.user_id = au.id
  left join (select distinct on (user_id) user_id, lansa_certified, verified, certified_at from public.user_certifications order by user_id, lansa_certified desc, updated_at desc nulls last) c on c.user_id = au.id
),
names as (select id, coalesce(nullif(trim(name), ''), split_part(email, '@', 1), 'A member') as label from u),
recent as (
  select 'signup' as kind, n.label as label, u.created_at as at from u join names n on n.id = u.id
  union all
  select 'certified', n.label || ' passed the ' || r.sector::text || ' exam', r.created_at from public.cert_results r join names n on n.id = r.user_id where r.pass_fail
  union all
  select 'organization', o.name || ' joined as a company', o.created_at from public.organizations o
  union all
  select 'job', j.title || coalesce(' at ' || o.name, ''), j.posted_at from public.job_listings_v2 j left join public.organizations o on o.id = j.organization_id
  union all
  select 'application', n.label || ' applied to ' || j.title, ap.created_at from public.job_applications_v2 ap join public.job_listings_v2 j on j.id = ap.job_id join names n on n.id = ap.applicant_user_id
  union all
  select 'match', na.label || ' matched with ' || nb.label, m.created_at from public.matches m join names na on na.id = m.user_a join names nb on nb.id = m.user_b
)
select jsonb_build_object(
  'generated_at', now(),
  'accounts', (select jsonb_build_object(
      'total', count(*),
      'with_profile', count(*) filter (where has_profile),
      'without_profile', count(*) filter (where not has_profile),
      'unconfirmed', count(*) filter (where email_confirmed_at is null),
      'onboarded', count(*) filter (where onboarded),
      'visible', count(*) filter (where visible),
      'new_7d', count(*) filter (where created_at > now() - interval '7 days'),
      'new_30d', count(*) filter (where created_at > now() - interval '30 days'),
      'active_7d', count(*) filter (where last_seen > now() - interval '7 days'),
      'active_30d', count(*) filter (where last_seen > now() - interval '30 days'),
      'job_seeker', count(*) filter (where user_type = 'job_seeker'),
      'employer', count(*) filter (where user_type = 'employer'),
      'mentor', count(*) filter (where user_type = 'mentor'),
      'not_set', count(*) filter (where user_type = 'not_set')
    ) from u),
  'recency', (select jsonb_build_object(
      'd0_7', count(*) filter (where last_seen > now() - interval '7 days'),
      'd8_14', count(*) filter (where last_seen <= now() - interval '7 days' and last_seen > now() - interval '14 days'),
      'd15_30', count(*) filter (where last_seen <= now() - interval '14 days' and last_seen > now() - interval '30 days'),
      'd31_90', count(*) filter (where last_seen <= now() - interval '30 days' and last_seen > now() - interval '90 days'),
      'd90_plus', count(*) filter (where last_seen <= now() - interval '90 days'),
      'never', count(*) filter (where last_seen is null)
    ) from u),
  'segments', (select coalesce(jsonb_agg(jsonb_build_object('segment', segment, 'user_type', user_type, 'users', n)), '[]'::jsonb)
      from (select segment, user_type, count(*) n from u where has_profile group by 1, 2) s),
  'signups_weekly', (select jsonb_agg(jsonb_build_object('week', w::date, 'users', (select count(*) from u where u.created_at >= w and u.created_at < w + interval '7 days')) order by w)
      from generate_series(date_trunc('week', now()) - interval '11 weeks', date_trunc('week', now()), interval '7 days') w),
  'certification', jsonb_build_object(
      'certified', (select count(*) from u where certified),
      'verified', (select count(*) from u where verified),
      'exams_started', (select count(*) from public.cert_sessions),
      'exams_finished', (select count(*) from public.cert_results),
      'exams_passed', (select count(*) from public.cert_results where pass_fail),
      'people_attempted', (select count(distinct user_id) from public.cert_sessions),
      'avg_days_to_certify', (select round(avg(extract(epoch from (certified_at - created_at)) / 86400)::numeric, 1) from u where certified and certified_at is not null and certified_at >= created_at),
      'by_sector', (select coalesce(jsonb_agg(jsonb_build_object('sector', sector, 'finished', finished, 'passed', passed) order by sector), '[]'::jsonb)
          from (select sector::text sector, count(*) finished, count(*) filter (where pass_fail) passed from public.cert_results group by 1) x)
    ),
  'marketplace', jsonb_build_object(
      'organizations', (select count(*) from public.organizations),
      'organizations_with_members', (select count(distinct organization_id) from public.organization_memberships where is_active),
      'organizations_verified', (select count(*) from public.organizations where verification_status = 'verified'),
      'jobs', (select count(*) from public.job_listings_v2),
      'jobs_open', (select count(*) from public.job_listings_v2 where is_active and (expires_at is null or expires_at > now())),
      'applications', (select count(*) from public.job_applications_v2),
      'applications_pending', (select count(*) from public.job_applications_v2 where status::text = 'pending'),
      'interest_shown', (select count(*) from public.swipes where direction::text in ('right', 'nudge')),
      'passes', (select count(*) from public.swipes where direction::text = 'left'),
      'matches', (select count(*) from public.matches)
    ),
  'payments', (select coalesce(jsonb_agg(jsonb_build_object('payment_type', payment_type, 'status', status, 'currency', currency, 'payments', n, 'amount_cents', cents)), '[]'::jsonb)
      from (select payment_type, status, currency, count(*) n, coalesce(sum(amount_cents), 0) cents from public.payments group by 1, 2, 3) x),
  'events', jsonb_build_object(
      'events', (select count(*) from public.event_campaigns),
      'published', (select count(*) from public.event_campaigns where is_published),
      'registrations', (select count(*) from public.event_registrations),
      'checked_in', (select count(*) from public.event_registrations where checked_in_at is not null)
    ),
  'coach', jsonb_build_object(
      'replies_7d', (select coalesce(sum(replies), 0) from public.ai_coach_usage where usage_date > current_date - 7),
      'members_7d', (select count(distinct user_id) from public.ai_coach_usage where usage_date > current_date - 7),
      'replies_all', (select coalesce(sum(replies), 0) from public.ai_coach_usage)
    ),
  'content', jsonb_build_object(
      'videos', (select count(*) from public.content_videos),
      'mentor_documents', (select count(*) from public.mentor_documents),
      'mentors', (select count(*) from public.mentor_profiles),
      'mentors_pending', (select count(*) from public.mentor_profiles where approval_status = 'pending'),
      'posts', (select count(*) from public.career_posts),
      'resume_exports', (select count(*) from public.resume_exports),
      'segment_emails_30d', (select count(*) from public.segment_email_log where email_sent_at > now() - interval '30 days')
    ),
  'recent', (select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'label', label, 'at', at) order by at desc), '[]'::jsonb)
      from (select * from recent where at is not null order by at desc limit 15) r)
);
$$;
revoke execute on function public.admin_overview_data() from public, anon, authenticated;

create or replace function public.admin_overview() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.admin_require();
  return public.admin_overview_data();
end $$;
revoke execute on function public.admin_overview() from public, anon;
grant execute on function public.admin_overview() to authenticated;

-- Lists for tables and exports
create or replace function public.admin_dataset_data(p_kind text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if p_kind = 'users' then
    select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc), '[]'::jsonb) into r from (
      select au.id as user_id, coalesce(nullif(trim(p.name), ''), null) as name, au.email,
        coalesce(a.user_type, 'not_set') as user_type,
        (p.user_id is not null) as has_profile,
        coalesce(p.onboarding_completed, false) as onboarding_completed,
        coalesce(p.color_admin::text, p.color_auto::text) as segment,
        (p.color_admin is not null) as segment_override,
        p.intent::text as intent, p.title, p.location,
        coalesce(p.visible_to_employers, false) as visible_to_employers,
        coalesce(c.lansa_certified, false) as certified,
        coalesce(c.lansa_certified and c.verified, false) as verified,
        c.certified_at,
        (select o.name from public.organization_memberships m join public.organizations o on o.id = m.organization_id where m.user_id = au.id and m.is_active order by m.created_at limit 1) as organization,
        au.created_at, au.email_confirmed_at, au.last_sign_in_at, p.last_active_at,
        greatest(p.last_active_at, au.last_sign_in_at) as last_seen
      from auth.users au
      left join public.user_profiles p on p.user_id = au.id
      left join (select distinct on (user_id) user_id, user_type from public.user_answers order by user_id, updated_at desc nulls last) a on a.user_id = au.id
      left join (select distinct on (user_id) user_id, lansa_certified, verified, certified_at from public.user_certifications order by user_id, lansa_certified desc, updated_at desc nulls last) c on c.user_id = au.id
    ) t;
  elsif p_kind = 'organizations' then
    select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc), '[]'::jsonb) into r from (
      select o.id, o.name, o.industry, o.size_range, o.city, o.country, o.website, o.plan_type, o.verification_status, o.is_active, o.created_at,
        (select count(*) from public.organization_memberships m where m.organization_id = o.id and m.is_active) as members,
        (select au.email from public.organization_memberships m join auth.users au on au.id = m.user_id where m.organization_id = o.id and m.is_active order by (m.role = 'owner') desc, m.created_at limit 1) as contact_email,
        (select count(*) from public.job_listings_v2 j where j.organization_id = o.id) as jobs,
        (select count(*) from public.job_listings_v2 j where j.organization_id = o.id and j.is_active and (j.expires_at is null or j.expires_at > now())) as jobs_open,
        (select count(*) from public.job_applications_v2 ap where ap.organization_id = o.id) as applications
      from public.organizations o
    ) t;
  elsif p_kind = 'jobs' then
    select coalesce(jsonb_agg(to_jsonb(t) order by t.posted_at desc nulls last), '[]'::jsonb) into r from (
      select j.id, j.title, o.name as organization, j.category, j.job_type::text as job_type, j.location, j.is_remote, j.salary_range,
        (j.is_active and (j.expires_at is null or j.expires_at > now())) as open, j.posted_at, j.expires_at,
        (select count(*) from public.job_applications_v2 ap where ap.job_id = j.id) as applications
      from public.job_listings_v2 j left join public.organizations o on o.id = j.organization_id
    ) t;
  elsif p_kind = 'applications' then
    select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc), '[]'::jsonb) into r from (
      select ap.id, j.title as job, o.name as organization, p.name as applicant, au.email as applicant_email, ap.status::text as status, ap.created_at, ap.updated_at
      from public.job_applications_v2 ap
      left join public.job_listings_v2 j on j.id = ap.job_id
      left join public.organizations o on o.id = coalesce(ap.organization_id, j.organization_id)
      left join public.user_profiles p on p.user_id = ap.applicant_user_id
      left join auth.users au on au.id = ap.applicant_user_id
    ) t;
  elsif p_kind = 'certifications' then
    select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc), '[]'::jsonb) into r from (
      select cr.id, p.name, au.email, cr.sector::text as sector, cr.total_score, cr.pass_fail as passed, coalesce(cr.high_performer, false) as high_performer,
        cc.verification_code, cr.created_at
      from public.cert_results cr
      left join public.user_profiles p on p.user_id = cr.user_id
      left join auth.users au on au.id = cr.user_id
      left join public.cert_certifications cc on cc.result_id = cr.id
    ) t;
  elsif p_kind = 'payments' then
    select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc), '[]'::jsonb) into r from (
      select pm.id, p.name, au.email, pm.payment_type, round(pm.amount_cents / 100.0, 2) as amount, pm.currency, pm.status, pm.provider, pm.created_at, pm.completed_at
      from public.payments pm
      left join public.user_profiles p on p.user_id = pm.user_id
      left join auth.users au on au.id = pm.user_id
    ) t;
  elsif p_kind = 'events' then
    select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc), '[]'::jsonb) into r from (
      select e.id, e.title, e.slug, o.name as organization, e.event_date, e.venue, e.is_published, e.registration_open, e.created_at,
        (select count(*) from public.event_registrations g where g.campaign_id = e.id) as registrations,
        (select count(*) from public.event_registrations g where g.campaign_id = e.id and g.checked_in_at is not null) as checked_in,
        (select count(*) from public.event_registrations g where g.campaign_id = e.id and g.email_status = 'failed') as pass_emails_failed
      from public.event_campaigns e left join public.organizations o on o.id = e.organization_id
    ) t;
  elsif p_kind = 'pass_emails' then
    select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc), '[]'::jsonb) into r from (
      select g.id, e.title as event, trim(coalesce(g.first_name, '') || ' ' || coalesce(g.last_name, '')) as guest, au.email, g.email_status, g.email_attempts, g.email_last_error, g.created_at
      from public.event_registrations g join public.event_campaigns e on e.id = g.campaign_id left join auth.users au on au.id = g.user_id
      where g.email_status is distinct from 'sent'
    ) t;
  elsif p_kind = 'segment_changes' then
    select coalesce(jsonb_agg(to_jsonb(t) order by t.email_sent_at desc), '[]'::jsonb) into r from (
      select l.id, p.name, au.email, l.old_segment::text as old_segment, l.new_segment::text as new_segment, l.email_sent_at
      from public.segment_email_log l
      left join public.user_profiles p on p.user_id = l.user_id
      left join auth.users au on au.id = l.user_id
      order by l.email_sent_at desc limit 5000
    ) t;
  elsif p_kind = 'segment_snapshots' then
    select coalesce(jsonb_agg(to_jsonb(t) order by t.snapshot_date desc, t.user_type, t.segment), '[]'::jsonb) into r from public.admin_segment_snapshots t;
  else
    raise exception 'Unknown list %', p_kind using errcode = '22023';
  end if;
  return r;
end $$;
revoke execute on function public.admin_dataset_data(text) from public, anon, authenticated;

create or replace function public.admin_dataset(p_kind text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.admin_require();
  return public.admin_dataset_data(p_kind);
end $$;
revoke execute on function public.admin_dataset(text) from public, anon;
grant execute on function public.admin_dataset(text) to authenticated;

select public.admin_capture_segment_snapshot();
select cron.schedule('admin-segment-snapshot', '5 4 * * *', $cron$select public.admin_capture_segment_snapshot()$cron$);
