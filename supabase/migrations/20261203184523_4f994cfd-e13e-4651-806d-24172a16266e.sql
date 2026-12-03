-- lovable-cron-fallback-reviewed: existing event-pass-retry timer, armed only while pass emails wait and removed when idle
CREATE OR REPLACE FUNCTION public.event_pass_retry_schedule(p_on boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- One lock for every arm/disarm so a disarm cannot interleave with a registration that is arming.
  PERFORM pg_advisory_xact_lock(hashtext('event-pass-retry'));
  IF p_on THEN
    IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'event-pass-retry') THEN
      PERFORM cron.schedule('event-pass-retry', '*/5 * * * *', 'SELECT public.event_pass_wake()');
    END IF;
    RETURN;
  END IF;
  -- Disarm only after re-checking under the lock that nothing is waiting.
  IF EXISTS (SELECT 1 FROM public.event_registrations
             WHERE email_status IN ('pending','sending')
                OR (email_status = 'failed' AND email_attempts < 5 AND email_next_attempt_at IS NOT NULL)) THEN
    RETURN;
  END IF;
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'event-pass-retry') THEN
    PERFORM cron.unschedule('event-pass-retry');
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.event_pass_enqueue_trigger()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Durable recovery first, in this same transaction; it commits together with the registration.
  IF NEW.email_status IS DISTINCT FROM 'sent' THEN PERFORM public.event_pass_retry_schedule(true); END IF;
  BEGIN PERFORM public.event_pass_wake(); EXCEPTION WHEN OTHERS THEN NULL; END; -- fast path only; never block an RSVP
  RETURN NEW;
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
  PERFORM public.event_pass_retry_schedule(true);
  BEGIN PERFORM public.event_pass_wake(); EXCEPTION WHEN OTHERS THEN NULL; END;
  RETURN jsonb_build_object('status','pending');
END $$;

REVOKE ALL ON FUNCTION public.event_pass_retry_schedule(boolean) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.event_pass_retry_schedule(boolean) TO service_role;
REVOKE ALL ON FUNCTION public.event_pass_enqueue_trigger() FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.event_requeue_pass_email(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.event_requeue_pass_email(uuid) TO authenticated;