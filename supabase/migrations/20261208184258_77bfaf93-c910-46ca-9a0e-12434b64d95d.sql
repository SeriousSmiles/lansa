create or replace function public.verify_certification(p_code text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'name', coalesce(nullif(trim(p.name), ''), 'LANSA member'),
    'sector', c.sector::text,
    'level', c.level::text,
    'date_issued', c.date_issued,
    'verification_code', c.verification_code,
    'total_score', r.total_score,
    'category_scores', r.category_scores
  )
  from public.cert_certifications c
  join public.cert_results r on r.id = c.result_id and r.pass_fail
  join public.user_profiles p on p.user_id = c.user_id
  where length(trim(coalesce(p_code, ''))) between 8 and 40
    and c.verification_code = upper(trim(p_code))
  limit 1
$$;

comment on function public.verify_certification(text) is 'Intentionally public SECURITY DEFINER: returns only what a printed certificate shows for an exact verification code.';

revoke execute on function public.verify_certification(text) from public;
grant execute on function public.verify_certification(text) to anon, authenticated, service_role;