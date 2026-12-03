ALTER TABLE public.event_campaigns
  ADD COLUMN IF NOT EXISTS event_date date,
  ADD COLUMN IF NOT EXISTS start_time time,
  ADD COLUMN IF NOT EXISTS time_note text;

CREATE OR REPLACE FUNCTION public.event_campaign_details_guard() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.time_note IS NOT NULL AND length(NEW.time_note) > 40 THEN RAISE EXCEPTION 'time note too long'; END IF;
  IF NEW.start_time IS NOT NULL AND NEW.event_date IS NULL THEN RAISE EXCEPTION 'add a date before a start time'; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS event_campaign_details_guard ON public.event_campaigns;
CREATE TRIGGER event_campaign_details_guard BEFORE INSERT OR UPDATE ON public.event_campaigns FOR EACH ROW EXECUTE FUNCTION public.event_campaign_details_guard();

UPDATE public.event_campaigns
SET event_date = '2027-01-15', start_time = NULL, time_note = 'Evening', venue = 'University of Curaçao · outdoors', timezone = 'America/Curacao', listing_status = 'unlisted'
WHERE slug = 'konekta';