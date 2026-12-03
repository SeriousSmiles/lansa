ALTER TABLE public.event_campaigns ADD COLUMN IF NOT EXISTS brand_color text;

CREATE OR REPLACE FUNCTION public.event_core_question_label(p_label text)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT regexp_replace(lower(coalesce(p_label,'')), '[^a-z0-9]+', '', 'g') = ANY (ARRAY[
    'name','firstname','lastname','fullname','yourname','yourfirstname','yourlastname','surname','givenname',
    'email','emailaddress','youremail','youremailaddress','mail','password','yourpassword','confirmpassword',
    'role','yourrole','student','areyouastudent','imastudent','company','studentorcompany','areyouastudentorcompany','joiningas','howareyoujoining',
    'companyname','yourcompany','yourcompanyname','whichcompany','organization','organisation','organizationname','organisationname','yourorganization','yourorganisation','irepresentacompany','representativecompany']);
$$;

CREATE OR REPLACE FUNCTION public.event_reject_core_questions(q jsonb)
RETURNS void LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE item jsonb; seen text[] := '{}'; k text;
BEGIN
  FOR item IN SELECT * FROM jsonb_array_elements(coalesce(q,'[]'::jsonb)) LOOP
    IF public.event_core_question_label(item->>'label') THEN RAISE EXCEPTION '"%" is already asked in every RSVP', item->>'label'; END IF;
    k := regexp_replace(lower(coalesce(item->>'label','')), '[^a-z0-9]+', '', 'g');
    IF k = ANY(seen) THEN RAISE EXCEPTION 'question "%" is asked twice', item->>'label'; END IF;
    seen := seen || k;
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.event_campaign_guard()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $function$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.slug <> OLD.slug THEN RAISE EXCEPTION 'event link cannot change'; END IF;
  IF TG_OP = 'UPDATE' AND NEW.organization_id <> OLD.organization_id THEN RAISE EXCEPTION 'host cannot change'; END IF;
  IF NEW.slug !~ '^[a-z0-9-]{3,40}$' THEN RAISE EXCEPTION 'invalid event link'; END IF;
  IF length(trim(NEW.title)) NOT BETWEEN 1 AND 80 THEN RAISE EXCEPTION 'title must be 1-80 characters'; END IF;
  IF NEW.welcome IS NOT NULL AND length(NEW.welcome) > 600 THEN RAISE EXCEPTION 'welcome text too long'; END IF;
  IF NEW.visual_key NOT IN ('willemstad','desk','community','plain') THEN RAISE EXCEPTION 'invalid visual'; END IF;
  IF NEW.accent NOT IN ('orange','blue','navy') THEN RAISE EXCEPTION 'invalid accent'; END IF;
  IF NEW.brand_color IS NOT NULL AND NEW.brand_color !~ '^#[0-9A-Fa-f]{6}$' THEN RAISE EXCEPTION 'brand color must look like #E8562F'; END IF;
  IF NEW.listing_status NOT IN ('unlisted','listed') THEN RAISE EXCEPTION 'invalid listing status'; END IF;
  IF NEW.venue IS NOT NULL AND length(NEW.venue) > 200 THEN RAISE EXCEPTION 'place too long'; END IF;
  IF NEW.timezone !~ '^[A-Za-z_]+(/[A-Za-z0-9_+-]+){0,2}$' OR NOT EXISTS (SELECT 1 FROM pg_timezone_names WHERE name = NEW.timezone) THEN RAISE EXCEPTION 'invalid time zone'; END IF;
  IF NEW.ends_at IS NOT NULL AND NEW.starts_at IS NOT NULL AND NEW.ends_at < NEW.starts_at THEN RAISE EXCEPTION 'end time must be after start time'; END IF;
  IF NEW.cover_url IS NOT NULL AND (NEW.cover_url NOT LIKE 'https://hrmklkcdxkeyttboosgr.supabase.co/storage/v1/object/public/user-uploads/event-assets/' || NEW.id::text || '/%' OR NEW.cover_url ~ '\.\.|[?#\s]') THEN RAISE EXCEPTION 'cover must be uploaded for this event'; END IF;
  PERFORM public.event_validate_questions(NEW.student_questions);
  PERFORM public.event_validate_questions(NEW.company_questions);
  -- Core-field duplicates are checked only for new or changed sets so existing records stay intact.
  IF TG_OP = 'INSERT' OR NEW.student_questions IS DISTINCT FROM OLD.student_questions THEN PERFORM public.event_reject_core_questions(NEW.student_questions); END IF;
  IF TG_OP = 'INSERT' OR NEW.company_questions IS DISTINCT FROM OLD.company_questions THEN PERFORM public.event_reject_core_questions(NEW.company_questions); END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.save_event_card(p_campaign_id uuid, p_headline text, p_phone text, p_photo_url text, p_share_phone boolean, p_share_email boolean, p_share_org boolean, p_share_photo boolean, p_is_shared boolean)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE uid uuid := auth.uid(); reg public.event_registrations; em text; tok text; card public.event_contact_cards;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'sign in required' USING ERRCODE = '28000'; END IF;
  SELECT * INTO reg FROM public.event_registrations WHERE campaign_id = p_campaign_id AND user_id = uid;
  IF NOT FOUND THEN RAISE EXCEPTION 'register for this event first'; END IF;
  SELECT email INTO em FROM auth.users WHERE id = uid AND email_confirmed_at IS NOT NULL;
  IF p_headline IS NOT NULL AND length(p_headline) > 80 THEN RAISE EXCEPTION 'headline too long'; END IF;
  IF nullif(p_phone,'') IS NOT NULL AND p_phone !~ '^\+[1-9][0-9]{7,14}$' THEN RAISE EXCEPTION 'phone must be an international number like +59995123456'; END IF;
  IF nullif(p_photo_url,'') IS NOT NULL AND (p_photo_url NOT LIKE 'https://hrmklkcdxkeyttboosgr.supabase.co/storage/v1/object/public/user-uploads/profile-images/' || uid::text || '/%' OR p_photo_url ~ '\.\.|[#\s]') THEN RAISE EXCEPTION 'photo must be your own upload'; END IF;
  tok := translate(encode(extensions.gen_random_bytes(18), 'base64'), '+/=', '-_');
  INSERT INTO public.event_contact_cards AS cc (registration_id, campaign_id, user_id, share_token, headline, phone, email, photo_url, share_phone, share_email, share_org, share_photo, is_shared)
  VALUES (reg.id, reg.campaign_id, uid, tok, nullif(trim(p_headline),''), nullif(p_phone,''), em, nullif(p_photo_url,''),
    coalesce(p_share_phone,true), coalesce(p_share_email,true), coalesce(p_share_org,true), coalesce(p_share_photo,true), coalesce(p_is_shared,false))
  ON CONFLICT (registration_id) DO UPDATE SET headline = EXCLUDED.headline, phone = EXCLUDED.phone, email = EXCLUDED.email, photo_url = EXCLUDED.photo_url,
    share_phone = EXCLUDED.share_phone, share_email = EXCLUDED.share_email, share_org = EXCLUDED.share_org, share_photo = EXCLUDED.share_photo,
    is_shared = EXCLUDED.is_shared, updated_at = now()
  RETURNING * INTO card;
  RETURN jsonb_build_object('id', card.id, 'share_token', card.share_token);
END $function$;

CREATE OR REPLACE FUNCTION public.my_event_connections()
 RETURNS TABLE(connection_id uuid, created_at timestamp with time zone, event_title text, event_slug text, first_name text, last_name text, guest_role text, organization_name text, headline text, phone text, email text, photo_url text, share_token text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
  SELECT x.id, x.created_at, c.title, c.slug, r.first_name, r.last_name, r.guest_role,
    CASE WHEN k.is_shared AND k.share_org THEN r.organization_name END, CASE WHEN k.is_shared THEN k.headline END,
    CASE WHEN k.share_phone AND k.is_shared THEN k.phone END, CASE WHEN k.share_email AND k.is_shared THEN k.email END,
    CASE WHEN k.share_photo AND k.is_shared THEN k.photo_url END, CASE WHEN k.is_shared THEN k.share_token END
  FROM public.event_connections x
  JOIN public.event_campaigns c ON c.id = x.campaign_id
  JOIN public.event_registrations r ON r.campaign_id = x.campaign_id AND r.user_id = CASE WHEN x.user_a = auth.uid() THEN x.user_b ELSE x.user_a END
  LEFT JOIN public.event_contact_cards k ON k.registration_id = r.id
  WHERE auth.uid() IN (x.user_a, x.user_b)
  ORDER BY x.created_at DESC;
$function$;

-- Internal metric (no API access): unique pairs, and pairs made while both were checked in and before a set end time.
CREATE OR REPLACE FUNCTION public.event_connection_metrics(p_campaign_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'connections', count(*),
    'connections_after_checkin', count(*) FILTER (WHERE ra.checked_in_at IS NOT NULL AND rb.checked_in_at IS NOT NULL
        AND ra.checked_in_at <= x.created_at AND rb.checked_in_at <= x.created_at
        AND (c.ends_at IS NULL OR x.created_at <= c.ends_at)))
  FROM public.event_connections x
  JOIN public.event_campaigns c ON c.id = x.campaign_id
  LEFT JOIN public.event_registrations ra ON ra.campaign_id = x.campaign_id AND ra.user_id = x.user_a
  LEFT JOIN public.event_registrations rb ON rb.campaign_id = x.campaign_id AND rb.user_id = x.user_b
  WHERE x.campaign_id = p_campaign_id;
$$;
REVOKE ALL ON FUNCTION public.event_connection_metrics(uuid) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.event_report(p_campaign_id uuid)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE res jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_event_organizer(p_campaign_id, auth.uid()) THEN RAISE EXCEPTION 'not an organizer of this event' USING ERRCODE = '42501'; END IF;
  SELECT jsonb_build_object(
    'rsvps', count(*), 'checkins', count(*) FILTER (WHERE checked_in_at IS NOT NULL),
    'student_rsvps', count(*) FILTER (WHERE guest_role = 'student'), 'company_rsvps', count(*) FILTER (WHERE guest_role = 'company'),
    'student_checkins', count(*) FILTER (WHERE guest_role = 'student' AND checked_in_at IS NOT NULL),
    'company_checkins', count(*) FILTER (WHERE guest_role = 'company' AND checked_in_at IS NOT NULL),
    'cards_shared', (SELECT count(*) FROM public.event_contact_cards WHERE campaign_id = p_campaign_id AND is_shared))
    || public.event_connection_metrics(p_campaign_id)
    || jsonb_build_object('ends_at', (SELECT ends_at FROM public.event_campaigns WHERE id = p_campaign_id))
  INTO res FROM public.event_registrations WHERE campaign_id = p_campaign_id;
  RETURN res;
END $function$;