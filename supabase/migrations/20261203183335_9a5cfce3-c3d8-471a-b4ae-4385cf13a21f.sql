-- lovable-cron-fallback-reviewed: retry timer is armed only while pass-email retries are waiting and unscheduled by the worker after drain; enqueue is trigger-driven
CREATE TABLE public.event_rsvp_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.event_campaigns(id) ON DELETE CASCADE,
  email text NOT NULL,
  payload jsonb NOT NULL,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '7 days',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.event_rsvp_drafts TO service_role;
ALTER TABLE public.event_rsvp_drafts ENABLE ROW LEVEL SECURITY;
CREATE INDEX event_rsvp_drafts_email_idx ON public.event_rsvp_drafts (lower(email), campaign_id);
CREATE INDEX event_rsvp_drafts_expires_idx ON public.event_rsvp_drafts (expires_at);

CREATE OR REPLACE FUNCTION public.save_event_rsvp_draft(p_slug text, p_email text, p_payload jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.event_campaigns; em text := lower(trim(coalesce(p_email,''))); new_id uuid;
BEGIN
  DELETE FROM public.event_rsvp_drafts WHERE expires_at < now();
  SELECT * INTO c FROM public.event_campaigns WHERE slug = p_slug AND is_published AND registration_open;
  IF NOT FOUND THEN RAISE EXCEPTION 'event not available'; END IF;
  IF length(em) > 254 OR em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN RAISE EXCEPTION 'invalid email'; END IF;
  IF jsonb_typeof(p_payload) <> 'object' OR octet_length(p_payload::text) > 20000 THEN RAISE EXCEPTION 'invalid draft'; END IF;
  IF (SELECT count(*) FROM public.event_rsvp_drafts WHERE lower(email) = em AND campaign_id = c.id) >= 5 THEN RAISE EXCEPTION 'too many pending drafts'; END IF;
  INSERT INTO public.event_rsvp_drafts (campaign_id, email, payload)
  VALUES (c.id, em, jsonb_build_object('first', left(p_payload->>'first',60), 'last', left(p_payload->>'last',60), 'role', p_payload->>'role', 'org', left(p_payload->>'org',120), 'answers', coalesce(p_payload->'answers','{}'::jsonb)))
  RETURNING id INTO new_id;
  RETURN new_id;
END $$;

CREATE OR REPLACE FUNCTION public.claim_event_rsvp_draft(p_draft uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); em text; d public.event_rsvp_drafts; s text;
BEGIN
  IF uid IS NULL THEN RETURN NULL; END IF;
  SELECT lower(email) INTO em FROM auth.users WHERE id = uid AND email_confirmed_at IS NOT NULL;
  IF em IS NULL THEN RETURN NULL; END IF;
  SELECT * INTO d FROM public.event_rsvp_drafts WHERE id = p_draft AND lower(email) = em AND expires_at > now();
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT slug INTO s FROM public.event_campaigns WHERE id = d.campaign_id;
  RETURN d.payload || jsonb_build_object('slug', s);
END $$;

CREATE OR REPLACE FUNCTION public.discard_event_rsvp_draft(p_draft uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE em text;
BEGIN
  SELECT lower(email) INTO em FROM auth.users WHERE id = auth.uid() AND email_confirmed_at IS NOT NULL;
  IF em IS NULL THEN RETURN; END IF;
  DELETE FROM public.event_rsvp_drafts WHERE id = p_draft AND lower(email) = em;
END $$;

REVOKE ALL ON FUNCTION public.save_event_rsvp_draft(text, text, jsonb) FROM public;
REVOKE ALL ON FUNCTION public.claim_event_rsvp_draft(uuid) FROM public, anon;
REVOKE ALL ON FUNCTION public.discard_event_rsvp_draft(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.save_event_rsvp_draft(text, text, jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_event_rsvp_draft(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.discard_event_rsvp_draft(uuid) TO authenticated;

-- Pass email outbox
ALTER TABLE public.event_registrations ADD COLUMN IF NOT EXISTS email_next_attempt_at timestamptz DEFAULT now();
UPDATE public.event_registrations SET email_next_attempt_at = now() WHERE email_status IN ('pending','failed') AND email_next_attempt_at IS NULL;
CREATE INDEX IF NOT EXISTS event_registrations_outbox_idx ON public.event_registrations (email_status, email_next_attempt_at) WHERE email_status <> 'sent';

-- Wakes the worker; the worker takes no ids and only drains due rows to each owner's confirmed address.
CREATE OR REPLACE FUNCTION public.event_pass_wake()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM net.http_post(
    url := 'https://hrmklkcdxkeyttboosgr.supabase.co/functions/v1/send-event-pass',
    headers := jsonb_build_object('Content-Type','application/json','apikey','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhybWtsa2NkeGtleXR0Ym9vc2dyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDY5NzQyNzQsImV4cCI6MjA2MjU1MDI3NH0.7X1DgS3CD8op6xcqfZhvQkoMhXs_qeKrrRMK1vqoGKs'),
    body := '{"mode":"drain"}'::jsonb);
END $$;

CREATE OR REPLACE FUNCTION public.event_pass_enqueue_trigger()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  BEGIN PERFORM public.event_pass_wake(); EXCEPTION WHEN OTHERS THEN NULL; END; -- never block an RSVP
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS event_pass_enqueue ON public.event_registrations;
CREATE TRIGGER event_pass_enqueue AFTER INSERT ON public.event_registrations FOR EACH ROW EXECUTE FUNCTION public.event_pass_enqueue_trigger();

-- Retry timer exists only while retries are waiting; the worker arms/disarms it.
CREATE OR REPLACE FUNCTION public.event_pass_retry_schedule(p_on boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_on THEN
    IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'event-pass-retry') THEN
      PERFORM cron.schedule('event-pass-retry', '*/5 * * * *', 'SELECT public.event_pass_wake()');
    END IF;
  ELSIF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'event-pass-retry') THEN
    PERFORM cron.unschedule('event-pass-retry');
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.event_requeue_pass_email(p_registration uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.event_registrations;
BEGIN
  SELECT * INTO r FROM public.event_registrations WHERE id = p_registration;
  IF NOT FOUND OR NOT public.is_event_organizer(r.campaign_id, auth.uid()) THEN RAISE EXCEPTION 'not allowed'; END IF;
  IF r.email_status = 'sent' THEN RETURN jsonb_build_object('status','sent'); END IF;
  UPDATE public.event_registrations SET email_status = 'pending', email_attempts = 0, email_next_attempt_at = now(), email_last_error = NULL
    WHERE id = r.id AND email_status <> 'sending';
  BEGIN PERFORM public.event_pass_wake(); EXCEPTION WHEN OTHERS THEN NULL; END;
  RETURN jsonb_build_object('status','pending');
END $$;

REVOKE ALL ON FUNCTION public.event_pass_wake() FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.event_pass_enqueue_trigger() FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.event_pass_retry_schedule(boolean) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.event_pass_retry_schedule(boolean) TO service_role;
REVOKE ALL ON FUNCTION public.event_requeue_pass_email(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.event_requeue_pass_email(uuid) TO authenticated;

UPDATE public.event_campaigns SET welcome = 'Meet students and local businesses. RSVP to receive your free event pass.'
WHERE slug = 'konekta' AND welcome = 'Meet students and local businesses outdoors at the University of Curaçao on Friday, 15 January 2027. The evening start time will be confirmed. RSVP to receive your free pass.';