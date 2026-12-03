ALTER TABLE public.event_campaigns
  ADD COLUMN IF NOT EXISTS role_style text NOT NULL DEFAULT 'student_company',
  ADD COLUMN IF NOT EXISTS host_mark text,
  ADD COLUMN IF NOT EXISTS program text,
  ADD COLUMN IF NOT EXISTS sponsors jsonb NOT NULL DEFAULT '[]'::jsonb;

CREATE OR REPLACE FUNCTION public.event_campaign_details_guard() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE s jsonb;
BEGIN
  IF NEW.time_note IS NOT NULL AND length(NEW.time_note) > 40 THEN RAISE EXCEPTION 'time note too long'; END IF;
  IF NEW.start_time IS NOT NULL AND NEW.event_date IS NULL THEN RAISE EXCEPTION 'add a date before a start time'; END IF;
  IF NEW.role_style NOT IN ('student_company','individual_organization') THEN RAISE EXCEPTION 'invalid guest choice style'; END IF;
  IF NEW.host_mark IS NOT NULL AND NEW.host_mark NOT IN ('uoc_konekta') THEN RAISE EXCEPTION 'invalid host mark'; END IF;
  IF NEW.program IS NOT NULL AND length(NEW.program) > 1500 THEN RAISE EXCEPTION 'program too long'; END IF;
  IF jsonb_typeof(NEW.sponsors) <> 'array' OR jsonb_array_length(NEW.sponsors) > 12 THEN RAISE EXCEPTION 'at most 12 sponsors'; END IF;
  FOR s IN SELECT * FROM jsonb_array_elements(NEW.sponsors) LOOP
    IF length(trim(coalesce(s->>'name',''))) NOT BETWEEN 1 AND 80 THEN RAISE EXCEPTION 'every sponsor needs a name'; END IF;
    IF (s->>'logo_url') IS NOT NULL AND ((s->>'logo_url') NOT LIKE 'https://hrmklkcdxkeyttboosgr.supabase.co/storage/v1/object/public/user-uploads/event-assets/' || NEW.id::text || '/%' OR (s->>'logo_url') ~ '\.\.|[?#\s]') THEN RAISE EXCEPTION 'sponsor logos must be uploaded for this event'; END IF;
  END LOOP;
  RETURN NEW;
END $$;

-- Organizer-approved Let's Link details for the existing, permanently printed /e/konekta campaign.
UPDATE public.event_campaigns SET
  title = 'Let’s Link',
  welcome = 'A hospitality and tourism networking evening hosted by UoC and Konektá. For nominated SBO students, UoC hospitality and tourism students and alumni, faculty and local industry representatives. Free to attend.',
  venue = 'University of Curaçao campus · outdoors',
  timezone = 'America/Curacao',
  event_date = '2028-01-15', start_time = '18:00', time_note = NULL,
  starts_at = '2028-01-15T22:00:00Z', ends_at = '2028-01-16T01:00:00Z',
  brand_color = '#28166B', host_mark = 'uoc_konekta', role_style = 'individual_organization'
WHERE id = '29d4c5d2-6f35-482c-bd59-6c31031f9900' AND slug = 'konekta';