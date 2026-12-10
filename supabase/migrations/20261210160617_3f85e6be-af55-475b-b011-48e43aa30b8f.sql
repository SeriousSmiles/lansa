ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS emailed_at timestamptz;

-- How a person is named in notifications: employers by company, members by their own name.
-- Returns NULL (never blanks) when nothing is known, so callers can change the wording.
CREATE OR REPLACE FUNCTION public.notification_display_name(p_user uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN EXISTS (SELECT 1 FROM public.user_answers a WHERE a.user_id = p_user AND a.user_type = 'employer')
    THEN COALESCE(
      (SELECT NULLIF(btrim(o.name), '') FROM public.organization_memberships m
         JOIN public.organizations o ON o.id = m.organization_id
        WHERE m.user_id = p_user AND m.is_active AND NULLIF(btrim(o.name), '') IS NOT NULL
        ORDER BY m.created_at LIMIT 1),
      (SELECT NULLIF(btrim(b.company_name), '') FROM public.business_profiles b WHERE b.user_id = p_user LIMIT 1),
      (SELECT NULLIF(btrim(regexp_replace(up.name, '\s+', ' ', 'g')), '') FROM public.user_profiles up WHERE up.user_id = p_user LIMIT 1))
    ELSE COALESCE(
      (SELECT NULLIF(btrim(regexp_replace(up.name, '\s+', ' ', 'g')), '') FROM public.user_profiles up WHERE up.user_id = p_user LIMIT 1),
      (SELECT NULLIF(btrim(b.company_name), '') FROM public.business_profiles b WHERE b.user_id = p_user LIMIT 1))
  END;
$$;
REVOKE ALL ON FUNCTION public.notification_display_name(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.notify_both_on_match()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_thread_id uuid;
  v_user_a_name text;
  v_user_b_name text;
BEGIN
  IF NEW.user_a = NEW.user_b THEN RETURN NEW; END IF;
  SELECT id INTO v_thread_id FROM public.chat_threads WHERE match_id = NEW.id LIMIT 1;
  v_user_a_name := public.notification_display_name(NEW.user_a);
  v_user_b_name := public.notification_display_name(NEW.user_b);
  INSERT INTO public.notifications (user_id, type, title, message, action_url, metadata)
  VALUES (NEW.user_a, 'match_created', '🎉 It''s a Match!',
    CASE WHEN v_user_b_name IS NOT NULL THEN 'You and ' || v_user_b_name || ' matched! Start chatting now.' ELSE 'You have a new match! Start chatting now.' END,
    CASE WHEN v_thread_id IS NOT NULL THEN '/chat/' || v_thread_id::text ELSE '/chat' END,
    jsonb_build_object('match_id', NEW.id, 'other_user_id', NEW.user_b, 'thread_id', v_thread_id));
  INSERT INTO public.notifications (user_id, type, title, message, action_url, metadata)
  VALUES (NEW.user_b, 'match_created', '🎉 It''s a Match!',
    CASE WHEN v_user_a_name IS NOT NULL THEN 'You and ' || v_user_a_name || ' matched! Start chatting now.' ELSE 'You have a new match! Start chatting now.' END,
    CASE WHEN v_thread_id IS NOT NULL THEN '/chat/' || v_thread_id::text ELSE '/chat' END,
    jsonb_build_object('match_id', NEW.id, 'other_user_id', NEW.user_a, 'thread_id', v_thread_id));
  RETURN NEW;
END;
$$;

-- Triggers on one table fire in name order: the notice must come after the chat thread exists.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid = 'public.matches'::regclass AND tgname = 'notify_both_on_match_trigger') THEN
    ALTER TRIGGER notify_both_on_match_trigger ON public.matches RENAME TO zz_notify_both_on_match_trigger;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.on_connection_request_accepted()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_thread_id uuid;
  v_requester_name text;
  v_recipient_name text;
BEGIN
  IF NEW.status = 'accepted' AND OLD.status = 'pending' THEN
    INSERT INTO public.chat_threads (participant_ids, context, connection_request_id, org_id, created_by, created_at)
    VALUES (ARRAY[NEW.requester_id, NEW.recipient_id], 'employee'::public.match_context, NEW.id, NEW.requester_org_id, NEW.requester_id, now())
    RETURNING id INTO v_thread_id;

    UPDATE public.connection_requests SET thread_id = v_thread_id, responded_at = now() WHERE id = NEW.id;

    v_requester_name := public.notification_display_name(NEW.requester_id);
    v_recipient_name := public.notification_display_name(NEW.recipient_id);

    -- The requester was waiting for an answer: in-app notice and email.
    INSERT INTO public.notifications (user_id, type, title, message, action_url, metadata)
    VALUES (NEW.requester_id, 'chat_request_accepted', 'Connection accepted! 🎉',
      COALESCE(v_recipient_name, 'Someone') || ' accepted your connection request. Start chatting now!',
      '/chat/' || v_thread_id,
      jsonb_build_object('other_user_id', NEW.recipient_id, 'thread_id', v_thread_id, 'kind', 'connection_accepted'));

    -- The recipient did the accepting: in-app notice only, no email.
    INSERT INTO public.notifications (user_id, type, title, message, action_url, metadata)
    VALUES (NEW.recipient_id, 'chat_request_accepted', 'Chat is now open',
      'You connected with ' || COALESCE(v_requester_name, 'someone') || '. Say hello!',
      '/chat/' || v_thread_id,
      jsonb_build_object('other_user_id', NEW.requester_id, 'thread_id', v_thread_id, 'kind', 'connection_accepted', 'skip_email', true));
  END IF;
  RETURN NEW;
END; $$;

CREATE OR REPLACE FUNCTION public.on_job_application_accepted()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_request_id uuid;
  v_thread_id uuid;
  v_job_title text;
  v_employer_id uuid;
  v_applicant_name text;
BEGIN
  IF NEW.status = 'accepted' AND (OLD.status IS NULL OR OLD.status <> 'accepted') THEN
    SELECT title, created_by INTO v_job_title, v_employer_id FROM public.job_listings_v2 WHERE id = NEW.job_id;
    IF v_employer_id IS NULL THEN RETURN NEW; END IF;

    IF EXISTS (
      SELECT 1 FROM public.connection_requests
      WHERE requester_id = v_employer_id AND recipient_id = NEW.applicant_user_id AND status IN ('pending', 'accepted')
    ) THEN
      RETURN NEW;
    END IF;

    INSERT INTO public.connection_requests (requester_id, recipient_id, status, source, job_listing_id)
    VALUES (v_employer_id, NEW.applicant_user_id, 'accepted', 'job_application', NEW.job_id)
    RETURNING id INTO v_request_id;

    INSERT INTO public.chat_threads (participant_ids, context, connection_request_id, created_by, created_at)
    VALUES (ARRAY[v_employer_id, NEW.applicant_user_id], 'employee'::public.match_context, v_request_id, v_employer_id, now())
    RETURNING id INTO v_thread_id;

    UPDATE public.connection_requests SET thread_id = v_thread_id, responded_at = now() WHERE id = v_request_id;

    v_applicant_name := public.notification_display_name(NEW.applicant_user_id);

    -- The candidate was waiting for an answer: in-app notice and email.
    INSERT INTO public.notifications (user_id, type, title, message, action_url, metadata)
    VALUES (NEW.applicant_user_id, 'chat_request_accepted', 'Application accepted! 🎉',
      'Your application for "' || COALESCE(v_job_title, 'a role') || '" was accepted. Chat is now open!',
      '/chat/' || v_thread_id,
      jsonb_build_object('other_user_id', v_employer_id, 'thread_id', v_thread_id, 'kind', 'application_accepted', 'job_id', NEW.job_id, 'job_title', v_job_title));

    -- The hiring side did the accepting: in-app notice only, no email.
    INSERT INTO public.notifications (user_id, type, title, message, action_url, metadata)
    VALUES (v_employer_id, 'chat_request_accepted', 'Candidate chat opened',
      'A chat with ' || COALESCE(v_applicant_name, 'the applicant') || ' is now open.',
      '/chat/' || v_thread_id,
      jsonb_build_object('other_user_id', NEW.applicant_user_id, 'thread_id', v_thread_id, 'kind', 'application_accepted', 'job_id', NEW.job_id, 'skip_email', true));
  END IF;
  RETURN NEW;
END; $$;

-- The email sender receives only the notification id and reads everything else itself.
CREATE OR REPLACE FUNCTION public.trigger_chat_notification_email()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $function$
DECLARE
  v_last_email_sent timestamptz;
BEGIN
  IF NEW.type NOT IN (
    'chat_request_received', 'chat_request_accepted', 'message_received',
    'employer_interest_received', 'employer_nudge_received', 'match_created', 'job_application_received'
  ) THEN
    RETURN NEW;
  END IF;

  IF COALESCE(NEW.metadata->>'skip_email', 'false') = 'true' THEN
    RETURN NEW;
  END IF;

  SELECT MAX(sent_at) INTO v_last_email_sent
  FROM public.chat_email_log
  WHERE user_id = NEW.user_id AND email_type = NEW.type::text AND sent_at > now() - INTERVAL '15 minutes';
  IF v_last_email_sent IS NOT NULL THEN
    RETURN NEW;
  END IF;

  PERFORM net.http_post(
    url := 'https://hrmklkcdxkeyttboosgr.supabase.co/functions/v1/send-chat-email',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhybWtsa2NkeGtleXR0Ym9vc2dyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDY5NzQyNzQsImV4cCI6MjA2MjU1MDI3NH0.7X1DgS3CD8op6xcqfZhvQkoMhXs_qeKrrRMK1vqoGKs'
    ),
    body := jsonb_build_object('notification_id', NEW.id)
  );

  INSERT INTO public.chat_email_log (user_id, email_type) VALUES (NEW.user_id, NEW.type::text);
  RETURN NEW;
END;
$function$;