CREATE TABLE public.event_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  welcome text,
  visual_key text NOT NULL DEFAULT 'willemstad',
  accent text NOT NULL DEFAULT 'orange',
  student_questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  company_questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_published boolean NOT NULL DEFAULT false,
  listing_status text NOT NULL DEFAULT 'unlisted',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX event_campaigns_org_idx ON public.event_campaigns(organization_id);

CREATE TABLE public.event_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.event_campaigns(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  guest_role text NOT NULL,
  first_name text NOT NULL,
  last_name text NOT NULL,
  organization_name text,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  pass_code text NOT NULL UNIQUE,
  checked_in_at timestamptz,
  checked_in_by uuid,
  email_status text NOT NULL DEFAULT 'pending',
  email_attempts integer NOT NULL DEFAULT 0,
  email_last_error text,
  email_sent_at timestamptz,
  email_claimed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, user_id)
);
CREATE INDEX event_registrations_user_idx ON public.event_registrations(user_id);
CREATE INDEX event_registrations_campaign_idx ON public.event_registrations(campaign_id);

GRANT SELECT ON public.event_campaigns TO anon;
GRANT SELECT, INSERT, UPDATE ON public.event_campaigns TO authenticated;
GRANT ALL ON public.event_campaigns TO service_role;
GRANT SELECT ON public.event_registrations TO authenticated;
GRANT ALL ON public.event_registrations TO service_role;

ALTER TABLE public.event_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_event_organizer(_campaign_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.event_campaigns c
    JOIN public.organization_memberships m ON m.organization_id = c.organization_id
    WHERE c.id = _campaign_id AND m.user_id = _user_id AND m.is_active
      AND m.role IN ('owner','admin','manager'));
$$;
REVOKE EXECUTE ON FUNCTION public.is_event_organizer(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_event_organizer(uuid, uuid) TO authenticated, service_role;

CREATE POLICY "Live events are public" ON public.event_campaigns FOR SELECT TO anon, authenticated USING (is_published);
CREATE POLICY "Organizers read their events" ON public.event_campaigns FOR SELECT TO authenticated
  USING (public.check_org_membership(auth.uid(), organization_id, ARRAY['owner','admin','manager']));
CREATE POLICY "Organizers create events" ON public.event_campaigns FOR INSERT TO authenticated
  WITH CHECK (public.check_org_membership(auth.uid(), organization_id, ARRAY['owner','admin','manager']));
CREATE POLICY "Organizers edit events" ON public.event_campaigns FOR UPDATE TO authenticated
  USING (public.check_org_membership(auth.uid(), organization_id, ARRAY['owner','admin','manager']))
  WITH CHECK (public.check_org_membership(auth.uid(), organization_id, ARRAY['owner','admin','manager']));

CREATE POLICY "Guests read own registration" ON public.event_registrations FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Organizers read registrations" ON public.event_registrations FOR SELECT TO authenticated USING (public.is_event_organizer(campaign_id, auth.uid()));

-- Question validation shared by trigger and RPC
CREATE OR REPLACE FUNCTION public.event_validate_questions(q jsonb) RETURNS void LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE item jsonb; ids text[] := '{}'; t text;
BEGIN
  IF jsonb_typeof(q) <> 'array' THEN RAISE EXCEPTION 'questions must be a list'; END IF;
  IF jsonb_array_length(q) > 12 THEN RAISE EXCEPTION 'at most 12 questions per set'; END IF;
  FOR item IN SELECT * FROM jsonb_array_elements(q) LOOP
    IF jsonb_typeof(item->'id') <> 'string' OR (item->>'id') !~ '^[a-z0-9_-]{1,40}$' THEN RAISE EXCEPTION 'invalid question id'; END IF;
    IF (item->>'id') = ANY(ids) THEN RAISE EXCEPTION 'duplicate question id %', item->>'id'; END IF;
    ids := ids || (item->>'id');
    IF coalesce(length(trim(item->>'label')),0) NOT BETWEEN 1 AND 200 THEN RAISE EXCEPTION 'question label must be 1-200 characters'; END IF;
    t := item->>'type';
    IF t NOT IN ('short_text','long_text','single_choice','multi_choice','yes_no') THEN RAISE EXCEPTION 'invalid question type %', t; END IF;
    IF t IN ('single_choice','multi_choice') THEN
      IF jsonb_typeof(item->'options') <> 'array' OR jsonb_array_length(item->'options') NOT BETWEEN 2 AND 10 THEN RAISE EXCEPTION 'choice questions need 2-10 options'; END IF;
    END IF;
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.event_campaign_guard() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.slug <> OLD.slug THEN RAISE EXCEPTION 'event link cannot change'; END IF;
  IF TG_OP = 'UPDATE' AND NEW.organization_id <> OLD.organization_id THEN RAISE EXCEPTION 'host cannot change'; END IF;
  IF NEW.slug !~ '^[a-z0-9-]{3,40}$' THEN RAISE EXCEPTION 'invalid event link'; END IF;
  IF length(trim(NEW.title)) NOT BETWEEN 1 AND 80 THEN RAISE EXCEPTION 'title must be 1-80 characters'; END IF;
  IF NEW.welcome IS NOT NULL AND length(NEW.welcome) > 600 THEN RAISE EXCEPTION 'welcome text too long'; END IF;
  IF NEW.visual_key NOT IN ('willemstad','desk','community','plain') THEN RAISE EXCEPTION 'invalid visual'; END IF;
  IF NEW.accent NOT IN ('orange','blue','navy') THEN RAISE EXCEPTION 'invalid accent'; END IF;
  IF NEW.listing_status NOT IN ('unlisted','listed') THEN RAISE EXCEPTION 'invalid listing status'; END IF;
  PERFORM public.event_validate_questions(NEW.student_questions);
  PERFORM public.event_validate_questions(NEW.company_questions);
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER event_campaign_guard BEFORE INSERT OR UPDATE ON public.event_campaigns FOR EACH ROW EXECUTE FUNCTION public.event_campaign_guard();

-- Register (or update answers) for the signed-in, email-confirmed caller.
CREATE OR REPLACE FUNCTION public.register_for_event(p_slug text, p_role text, p_first_name text, p_last_name text, p_organization_name text, p_answers jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.event_campaigns; uid uuid := auth.uid(); qs jsonb; item jsonb; v jsonb; clean jsonb := '{}'::jsonb; code text; r public.event_registrations; alphabet text := 'ABCDEFGHJKMNPQRSTVWXYZ23456789'; b bytea; i int;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'sign in required' USING ERRCODE = '28000'; END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = uid AND email_confirmed_at IS NOT NULL) THEN RAISE EXCEPTION 'email not confirmed' USING ERRCODE = '28000'; END IF;
  SELECT * INTO c FROM public.event_campaigns WHERE slug = p_slug AND is_published;
  IF NOT FOUND THEN RAISE EXCEPTION 'event not available'; END IF;
  IF p_role NOT IN ('student','company') THEN RAISE EXCEPTION 'invalid role'; END IF;
  IF length(trim(coalesce(p_first_name,''))) NOT BETWEEN 1 AND 60 OR length(trim(coalesce(p_last_name,''))) NOT BETWEEN 1 AND 60 THEN RAISE EXCEPTION 'first and last name are required'; END IF;
  IF p_role = 'company' AND p_organization_name IS NOT NULL AND length(p_organization_name) > 120 THEN RAISE EXCEPTION 'organization name too long'; END IF;
  IF jsonb_typeof(coalesce(p_answers,'{}'::jsonb)) <> 'object' THEN RAISE EXCEPTION 'answers must be an object'; END IF;
  qs := CASE WHEN p_role = 'student' THEN c.student_questions ELSE c.company_questions END;
  FOR item IN SELECT * FROM jsonb_array_elements(qs) LOOP
    v := p_answers -> (item->>'id');
    IF v IS NULL OR v = 'null'::jsonb OR v = '""'::jsonb OR v = '[]'::jsonb THEN
      IF coalesce((item->>'required')::boolean,false) THEN RAISE EXCEPTION 'answer required: %', item->>'label'; END IF;
      CONTINUE;
    END IF;
    CASE item->>'type'
      WHEN 'short_text' THEN IF jsonb_typeof(v) <> 'string' OR length(v#>>'{}') > 200 THEN RAISE EXCEPTION 'invalid answer: %', item->>'label'; END IF;
      WHEN 'long_text' THEN IF jsonb_typeof(v) <> 'string' OR length(v#>>'{}') > 1000 THEN RAISE EXCEPTION 'invalid answer: %', item->>'label'; END IF;
      WHEN 'yes_no' THEN IF jsonb_typeof(v) <> 'boolean' THEN RAISE EXCEPTION 'invalid answer: %', item->>'label'; END IF;
      WHEN 'single_choice' THEN IF jsonb_typeof(v) <> 'string' OR NOT (item->'options') ? (v#>>'{}') THEN RAISE EXCEPTION 'invalid answer: %', item->>'label'; END IF;
      WHEN 'multi_choice' THEN
        IF jsonb_typeof(v) <> 'array' OR EXISTS (SELECT 1 FROM jsonb_array_elements(v) e WHERE jsonb_typeof(e) <> 'string' OR NOT (item->'options') ? (e#>>'{}')) THEN RAISE EXCEPTION 'invalid answer: %', item->>'label'; END IF;
    END CASE;
    clean := clean || jsonb_build_object(item->>'id', v);
  END LOOP;

  SELECT * INTO r FROM public.event_registrations WHERE campaign_id = c.id AND user_id = uid;
  IF FOUND THEN
    UPDATE public.event_registrations SET guest_role = p_role, first_name = trim(p_first_name), last_name = trim(p_last_name),
      organization_name = CASE WHEN p_role = 'company' THEN nullif(trim(p_organization_name),'') END, answers = clean, updated_at = now()
      WHERE id = r.id RETURNING * INTO r;
    RETURN jsonb_build_object('registration_id', r.id, 'created', false);
  END IF;

  LOOP
    b := extensions.gen_random_bytes(12); code := '';
    FOR i IN 0..11 LOOP code := code || substr(alphabet, (get_byte(b,i) % 30) + 1, 1); END LOOP;
    code := substr(code,1,4)||'-'||substr(code,5,4)||'-'||substr(code,9,4);
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.event_registrations WHERE pass_code = code);
  END LOOP;
  INSERT INTO public.event_registrations (campaign_id, user_id, guest_role, first_name, last_name, organization_name, answers, pass_code)
  VALUES (c.id, uid, p_role, trim(p_first_name), trim(p_last_name), CASE WHEN p_role='company' THEN nullif(trim(p_organization_name),'') END, clean, code)
  ON CONFLICT (campaign_id, user_id) DO NOTHING RETURNING * INTO r;
  IF r.id IS NULL THEN SELECT * INTO r FROM public.event_registrations WHERE campaign_id = c.id AND user_id = uid; RETURN jsonb_build_object('registration_id', r.id, 'created', false); END IF;
  RETURN jsonb_build_object('registration_id', r.id, 'created', true);
END $$;
REVOKE EXECUTE ON FUNCTION public.register_for_event(text,text,text,text,text,jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.register_for_event(text,text,text,text,text,jsonb) TO authenticated;

-- Organizer check-in by pass code; repeat scans are idempotent.
CREATE OR REPLACE FUNCTION public.event_check_in(p_campaign_id uuid, p_code text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.event_registrations; norm text; was boolean;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_event_organizer(p_campaign_id, auth.uid()) THEN RAISE EXCEPTION 'not an organizer of this event' USING ERRCODE = '42501'; END IF;
  norm := upper(regexp_replace(coalesce(p_code,''), '[^A-Za-z0-9]', '', 'g'));
  IF length(norm) <> 12 THEN RETURN jsonb_build_object('status','not_found'); END IF;
  norm := substr(norm,1,4)||'-'||substr(norm,5,4)||'-'||substr(norm,9,4);
  SELECT * INTO r FROM public.event_registrations WHERE campaign_id = p_campaign_id AND pass_code = norm FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('status','not_found'); END IF;
  was := r.checked_in_at IS NOT NULL;
  IF NOT was THEN UPDATE public.event_registrations SET checked_in_at = now(), checked_in_by = auth.uid(), updated_at = now() WHERE id = r.id RETURNING * INTO r; END IF;
  RETURN jsonb_build_object('status', CASE WHEN was THEN 'already' ELSE 'checked_in' END, 'first_name', r.first_name, 'last_name', r.last_name, 'guest_role', r.guest_role, 'organization_name', r.organization_name, 'checked_in_at', r.checked_in_at);
END $$;
REVOKE EXECUTE ON FUNCTION public.event_check_in(uuid,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.event_check_in(uuid,text) TO authenticated;

INSERT INTO public.event_campaigns (organization_id, slug, title, welcome, is_published, listing_status)
VALUES ('f782d3ca-67c0-4c4a-8f48-96c71e0f3767', 'konekta', 'Konektá', 'A free class hosted by Konekta. Reserve your seat and get your pass.', true, 'unlisted');