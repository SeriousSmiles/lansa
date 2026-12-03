CREATE OR REPLACE FUNCTION public.get_event_host_name(p_slug text)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT o.name FROM public.event_campaigns c JOIN public.organizations o ON o.id = c.organization_id
  WHERE c.slug = p_slug AND c.is_published;
$$;
GRANT EXECUTE ON FUNCTION public.get_event_host_name(text) TO anon, authenticated;