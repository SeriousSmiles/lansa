CREATE OR REPLACE FUNCTION public.discover_candidates(
  p_context public.match_context DEFAULT 'employee',
  p_skills text[] DEFAULT NULL,
  p_limit integer DEFAULT 20,
  p_certified_only boolean DEFAULT true
)
RETURNS TABLE (
  user_id uuid,
  name text,
  title text,
  about_text text,
  profile_image text,
  skills text[],
  cover_color text,
  highlight_color text,
  professional_goal text,
  biggest_challenge text,
  location text,
  experiences jsonb,
  education jsonb,
  languages jsonb,
  achievements jsonb,
  is_certified boolean,
  cert_sectors text[]
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT
    p.user_id, p.name, p.title, p.about_text, p.profile_image, p.skills,
    p.cover_color, p.highlight_color, p.professional_goal, p.biggest_challenge,
    p.location, p.experiences, p.education, p.languages, p.achievements,
    (uc.user_id IS NOT NULL) AS is_certified,
    COALESCE(
      (SELECT array_agg(DISTINCT c.sector::text) FROM public.cert_certifications c WHERE c.user_id = p.user_id),
      '{}'::text[]
    ) AS cert_sectors
  FROM public.user_profiles_public p
  LEFT JOIN public.user_certifications uc
    ON uc.user_id = p.user_id AND uc.lansa_certified = true AND uc.verified = true
  WHERE (SELECT auth.uid()) IS NOT NULL
    AND p.user_id <> (SELECT auth.uid())
    AND btrim(COALESCE(p.name, '')) <> ''
    AND (NOT COALESCE(p_certified_only, true) OR uc.user_id IS NOT NULL)
    AND NOT EXISTS (
      SELECT 1 FROM public.swipes s
      WHERE s.swiper_user_id = (SELECT auth.uid())
        AND s.target_user_id = p.user_id
        AND s.context = p_context
    )
    AND (
      COALESCE(cardinality(p_skills), 0) = 0
      OR EXISTS (
        SELECT 1
        FROM unnest(p.skills) AS ps(skill), unnest(p_skills) AS q(skill)
        WHERE position(lower(q.skill) IN lower(ps.skill)) > 0
      )
    )
  ORDER BY p.user_id
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 20), 1), 100);
$$;

REVOKE EXECUTE ON FUNCTION public.discover_candidates(public.match_context, text[], integer, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.discover_candidates(public.match_context, text[], integer, boolean) TO authenticated, service_role;