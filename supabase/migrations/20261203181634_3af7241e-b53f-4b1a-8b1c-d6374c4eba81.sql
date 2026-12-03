ALTER TABLE public.event_campaigns
  ADD COLUMN IF NOT EXISTS venue text,
  ADD COLUMN IF NOT EXISTS starts_at timestamptz,
  ADD COLUMN IF NOT EXISTS ends_at timestamptz,
  ADD COLUMN IF NOT EXISTS timezone text NOT NULL DEFAULT 'America/Curacao',
  ADD COLUMN IF NOT EXISTS cover_url text,
  ADD COLUMN IF NOT EXISTS registration_open boolean NOT NULL DEFAULT true;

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
  IF NEW.venue IS NOT NULL AND length(NEW.venue) > 200 THEN RAISE EXCEPTION 'place too long'; END IF;
  IF NEW.timezone !~ '^[A-Za-z_]+(/[A-Za-z0-9_+-]+){0,2}$' OR NOT EXISTS (SELECT 1 FROM pg_timezone_names WHERE name = NEW.timezone) THEN RAISE EXCEPTION 'invalid time zone'; END IF;
  IF NEW.ends_at IS NOT NULL AND NEW.starts_at IS NOT NULL AND NEW.ends_at < NEW.starts_at THEN RAISE EXCEPTION 'end time must be after start time'; END IF;
  IF NEW.cover_url IS NOT NULL AND position('/storage/v1/object/public/user-uploads/event-assets/' || NEW.id::text || '/' in NEW.cover_url) = 0 THEN RAISE EXCEPTION 'cover must be uploaded for this event'; END IF;
  PERFORM public.event_validate_questions(NEW.student_questions);
  PERFORM public.event_validate_questions(NEW.company_questions);
  NEW.updated_at := now();
  RETURN NEW;
END $$;

-- Same as before, plus: new registrations require registration_open.
CREATE OR REPLACE FUNCTION public.register_for_event(p_slug text, p_role text, p_first_name text, p_last_name text, p_organization_name text, p_answers jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.event_campaigns; uid uuid := auth.uid(); qs jsonb; item jsonb; v jsonb; clean jsonb := '{}'::jsonb; code text; r public.event_registrations; alphabet text := 'ABCDEFGHJKMNPQRSTVWXYZ23456789'; b bytea; i int;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'sign in required' USING ERRCODE = '28000'; END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = uid AND email_confirmed_at IS NOT NULL) THEN RAISE EXCEPTION 'email not confirmed' USING ERRCODE = '28000'; END IF;
  SELECT * INTO c FROM public.event_campaigns WHERE slug = p_slug AND is_published;
  IF NOT FOUND THEN RAISE EXCEPTION 'event not available'; END IF;
  IF NOT c.registration_open AND NOT EXISTS (SELECT 1 FROM public.event_registrations WHERE campaign_id = c.id AND user_id = uid) THEN RAISE EXCEPTION 'registration is closed'; END IF;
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

-- Contact cards: one per registration, owner-only table access.
CREATE TABLE public.event_contact_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id uuid NOT NULL UNIQUE REFERENCES public.event_registrations(id) ON DELETE CASCADE,
  campaign_id uuid NOT NULL REFERENCES public.event_campaigns(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  share_token text NOT NULL UNIQUE,
  headline text,
  phone text,
  email text,
  photo_url text,
  share_phone boolean NOT NULL DEFAULT true,
  share_email boolean NOT NULL DEFAULT true,
  share_org boolean NOT NULL DEFAULT true,
  share_photo boolean NOT NULL DEFAULT true,
  is_shared boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX event_contact_cards_user_idx ON public.event_contact_cards(user_id);
GRANT SELECT ON public.event_contact_cards TO authenticated;
GRANT ALL ON public.event_contact_cards TO service_role;
ALTER TABLE public.event_contact_cards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read their event card" ON public.event_contact_cards FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.event_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.event_campaigns(id) ON DELETE CASCADE,
  user_a uuid NOT NULL,
  user_b uuid NOT NULL,
  initiated_by uuid NOT NULL,
  method text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT event_connections_order CHECK (user_a < user_b),
  CONSTRAINT event_connections_method CHECK (method IN ('scan','link')),
  UNIQUE (campaign_id, user_a, user_b)
);
CREATE INDEX event_connections_a_idx ON public.event_connections(user_a);
CREATE INDEX event_connections_b_idx ON public.event_connections(user_b);
GRANT SELECT ON public.event_connections TO authenticated;
GRANT ALL ON public.event_connections TO service_role;
ALTER TABLE public.event_connections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Participants read their connections" ON public.event_connections FOR SELECT TO authenticated USING (auth.uid() IN (user_a, user_b));

-- Create or update the caller's own card for an event they registered for.
CREATE OR REPLACE FUNCTION public.save_event_card(p_campaign_id uuid, p_headline text, p_phone text, p_photo_url text,
  p_share_phone boolean, p_share_email boolean, p_share_org boolean, p_share_photo boolean, p_is_shared boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); reg public.event_registrations; em text; tok text; card public.event_contact_cards;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'sign in required' USING ERRCODE = '28000'; END IF;
  SELECT * INTO reg FROM public.event_registrations WHERE campaign_id = p_campaign_id AND user_id = uid;
  IF NOT FOUND THEN RAISE EXCEPTION 'register for this event first'; END IF;
  SELECT email INTO em FROM auth.users WHERE id = uid AND email_confirmed_at IS NOT NULL;
  IF p_headline IS NOT NULL AND length(p_headline) > 80 THEN RAISE EXCEPTION 'headline too long'; END IF;
  IF nullif(p_phone,'') IS NOT NULL AND p_phone !~ '^\+[1-9][0-9]{7,14}$' THEN RAISE EXCEPTION 'phone must be an international number like +59995123456'; END IF;
  IF nullif(p_photo_url,'') IS NOT NULL AND position('/storage/v1/object/public/user-uploads/profile-images/' || uid::text || '/' in p_photo_url) = 0 THEN RAISE EXCEPTION 'photo must be your own upload'; END IF;
  tok := translate(encode(extensions.gen_random_bytes(18), 'base64'), '+/=', '-_');
  INSERT INTO public.event_contact_cards AS cc (registration_id, campaign_id, user_id, share_token, headline, phone, email, photo_url, share_phone, share_email, share_org, share_photo, is_shared)
  VALUES (reg.id, reg.campaign_id, uid, tok, nullif(trim(p_headline),''), nullif(p_phone,''), em, nullif(p_photo_url,''),
    coalesce(p_share_phone,true), coalesce(p_share_email,true), coalesce(p_share_org,true), coalesce(p_share_photo,true), coalesce(p_is_shared,false))
  ON CONFLICT (registration_id) DO UPDATE SET headline = EXCLUDED.headline, phone = EXCLUDED.phone, email = EXCLUDED.email, photo_url = EXCLUDED.photo_url,
    share_phone = EXCLUDED.share_phone, share_email = EXCLUDED.share_email, share_org = EXCLUDED.share_org, share_photo = EXCLUDED.share_photo,
    is_shared = EXCLUDED.is_shared, updated_at = now()
  RETURNING * INTO card;
  RETURN jsonb_build_object('id', card.id, 'share_token', card.share_token);
END $$;
REVOKE EXECUTE ON FUNCTION public.save_event_card(uuid,text,text,text,boolean,boolean,boolean,boolean,boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.save_event_card(uuid,text,text,text,boolean,boolean,boolean,boolean,boolean) TO authenticated;

-- Shared fields of a card, only for signed-in guests of the same event (or its owner).
CREATE OR REPLACE FUNCTION public.get_event_card(p_token text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); card public.event_contact_cards; reg public.event_registrations; c public.event_campaigns; connected boolean;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'sign in required' USING ERRCODE = '28000'; END IF;
  SELECT * INTO card FROM public.event_contact_cards WHERE share_token = p_token;
  IF NOT FOUND OR (NOT card.is_shared AND card.user_id <> uid) THEN RETURN jsonb_build_object('status','not_found'); END IF;
  SELECT * INTO c FROM public.event_campaigns WHERE id = card.campaign_id;
  IF card.user_id <> uid AND NOT EXISTS (SELECT 1 FROM public.event_registrations WHERE campaign_id = card.campaign_id AND user_id = uid) THEN
    RETURN jsonb_build_object('status','not_registered','event_title', c.title, 'event_slug', c.slug);
  END IF;
  SELECT * INTO reg FROM public.event_registrations WHERE id = card.registration_id;
  connected := EXISTS (SELECT 1 FROM public.event_connections WHERE campaign_id = card.campaign_id AND user_a = least(uid, card.user_id) AND user_b = greatest(uid, card.user_id));
  RETURN jsonb_build_object('status', CASE WHEN card.user_id = uid THEN 'self' ELSE 'ok' END, 'connected', connected,
    'event_title', c.title, 'event_slug', c.slug, 'first_name', reg.first_name, 'last_name', reg.last_name, 'guest_role', reg.guest_role,
    'organization_name', CASE WHEN card.share_org THEN reg.organization_name END, 'headline', card.headline,
    'phone', CASE WHEN card.share_phone THEN card.phone END, 'email', CASE WHEN card.share_email THEN card.email END,
    'photo_url', CASE WHEN card.share_photo THEN card.photo_url END, 'share_token', card.share_token);
END $$;
REVOKE EXECUTE ON FUNCTION public.get_event_card(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_event_card(text) TO authenticated;

-- Save a connection from an explicitly shared card. Idempotent, undirected, same event only.
CREATE OR REPLACE FUNCTION public.save_event_connection(p_token text, p_method text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); card public.event_contact_cards; ins uuid;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'sign in required' USING ERRCODE = '28000'; END IF;
  IF p_method NOT IN ('scan','link') THEN RAISE EXCEPTION 'invalid method'; END IF;
  SELECT * INTO card FROM public.event_contact_cards WHERE share_token = p_token AND is_shared;
  IF NOT FOUND THEN RETURN jsonb_build_object('status','not_found'); END IF;
  IF card.user_id = uid THEN RETURN jsonb_build_object('status','self'); END IF;
  IF NOT EXISTS (SELECT 1 FROM public.event_registrations WHERE campaign_id = card.campaign_id AND user_id = uid) THEN RETURN jsonb_build_object('status','not_registered'); END IF;
  INSERT INTO public.event_connections (campaign_id, user_a, user_b, initiated_by, method)
  VALUES (card.campaign_id, least(uid, card.user_id), greatest(uid, card.user_id), uid, p_method)
  ON CONFLICT (campaign_id, user_a, user_b) DO NOTHING RETURNING id INTO ins;
  RETURN jsonb_build_object('status', CASE WHEN ins IS NULL THEN 'already' ELSE 'created' END);
END $$;
REVOKE EXECUTE ON FUNCTION public.save_event_connection(text,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.save_event_connection(text,text) TO authenticated;

-- The caller's connections with the other person's currently shared fields.
CREATE OR REPLACE FUNCTION public.my_event_connections()
RETURNS TABLE(connection_id uuid, created_at timestamptz, event_title text, event_slug text, first_name text, last_name text, guest_role text,
  organization_name text, headline text, phone text, email text, photo_url text, share_token text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT x.id, x.created_at, c.title, c.slug, r.first_name, r.last_name, r.guest_role,
    CASE WHEN coalesce(k.share_org, true) THEN r.organization_name END, k.headline,
    CASE WHEN k.share_phone AND k.is_shared THEN k.phone END, CASE WHEN k.share_email AND k.is_shared THEN k.email END,
    CASE WHEN k.share_photo AND k.is_shared THEN k.photo_url END, CASE WHEN k.is_shared THEN k.share_token END
  FROM public.event_connections x
  JOIN public.event_campaigns c ON c.id = x.campaign_id
  JOIN public.event_registrations r ON r.campaign_id = x.campaign_id AND r.user_id = CASE WHEN x.user_a = auth.uid() THEN x.user_b ELSE x.user_a END
  LEFT JOIN public.event_contact_cards k ON k.registration_id = r.id
  WHERE auth.uid() IN (x.user_a, x.user_b)
  ORDER BY x.created_at DESC;
$$;
REVOKE EXECUTE ON FUNCTION public.my_event_connections() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_event_connections() TO authenticated;

-- Organizer-only totals for one event.
CREATE OR REPLACE FUNCTION public.event_report(p_campaign_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE res jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_event_organizer(p_campaign_id, auth.uid()) THEN RAISE EXCEPTION 'not an organizer of this event' USING ERRCODE = '42501'; END IF;
  SELECT jsonb_build_object(
    'rsvps', count(*), 'checkins', count(*) FILTER (WHERE checked_in_at IS NOT NULL),
    'student_rsvps', count(*) FILTER (WHERE guest_role = 'student'), 'company_rsvps', count(*) FILTER (WHERE guest_role = 'company'),
    'student_checkins', count(*) FILTER (WHERE guest_role = 'student' AND checked_in_at IS NOT NULL),
    'company_checkins', count(*) FILTER (WHERE guest_role = 'company' AND checked_in_at IS NOT NULL),
    'cards_shared', (SELECT count(*) FROM public.event_contact_cards WHERE campaign_id = p_campaign_id AND is_shared),
    'connections', (SELECT count(*) FROM public.event_connections WHERE campaign_id = p_campaign_id))
  INTO res FROM public.event_registrations WHERE campaign_id = p_campaign_id;
  RETURN res;
END $$;
REVOKE EXECUTE ON FUNCTION public.event_report(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.event_report(uuid) TO authenticated;

-- Organizers upload event covers into event-assets/<campaign id>/ in the existing public uploads bucket.
CREATE POLICY "Organizers upload event assets" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'user-uploads' AND (storage.foldername(name))[1] = 'event-assets'
    AND (storage.foldername(name))[2] ~ '^[0-9a-f-]{36}$' AND public.is_event_organizer(((storage.foldername(name))[2])::uuid, auth.uid()));

-- Copy correction for the seed only when it was never edited.
UPDATE public.event_campaigns SET welcome = 'Meet students and local businesses. RSVP to receive your free event pass.'
WHERE slug = 'konekta' AND welcome = 'A free class hosted by Konekta. Reserve your seat and get your pass.';