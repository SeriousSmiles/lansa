-- Run with the SQL tool; it always rolls back. Expects METRICS_TEST_OK dup=0 {connections: 4, connections_after_checkin: 1}.
DO $$
DECLARE u uuid[]; cid uuid; m jsonb; dup int;
BEGIN
  SELECT array_agg(id) INTO u FROM (SELECT id FROM auth.users ORDER BY created_at LIMIT 4) s;
  ALTER TABLE public.event_registrations DISABLE TRIGGER event_pass_enqueue; -- never wake the mailer in a test
  INSERT INTO public.event_campaigns (organization_id, slug, title, is_published, ends_at)
  VALUES ('f782d3ca-67c0-4c4a-8f48-96c71e0f3767', 'qa-metrics-rollback', 'QA', false, now() + interval '1 hour') RETURNING id INTO cid;
  INSERT INTO public.event_registrations (campaign_id, user_id, guest_role, first_name, last_name, pass_code, checked_in_at) VALUES
    (cid, u[1], 'student', 'A','A','QA-1', now() - interval '2 hours'), (cid, u[2], 'company', 'B','B','QA-2', now() - interval '90 minutes'),
    (cid, u[3], 'student', 'C','C','QA-3', NULL), (cid, u[4], 'student', 'D','D','QA-4', now() - interval '10 minutes');
  INSERT INTO public.event_connections (campaign_id, user_a, user_b, initiated_by, method, created_at) VALUES (cid, least(u[1],u[2]), greatest(u[1],u[2]), u[1], 'scan', now() - interval '1 hour');
  INSERT INTO public.event_connections (campaign_id, user_a, user_b, initiated_by, method) VALUES (cid, least(u[2],u[1]), greatest(u[2],u[1]), u[2], 'scan') ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS dup = ROW_COUNT;
  INSERT INTO public.event_connections (campaign_id, user_a, user_b, initiated_by, method) VALUES (cid, least(u[1],u[3]), greatest(u[1],u[3]), u[1], 'link');
  INSERT INTO public.event_connections (campaign_id, user_a, user_b, initiated_by, method, created_at) VALUES (cid, least(u[2],u[4]), greatest(u[2],u[4]), u[2], 'link', now() - interval '1 hour');
  UPDATE public.event_campaigns SET ends_at = now() - interval '5 minutes' WHERE id = cid;
  INSERT INTO public.event_connections (campaign_id, user_a, user_b, initiated_by, method) VALUES (cid, least(u[1],u[4]), greatest(u[1],u[4]), u[1], 'scan');
  m := public.event_connection_metrics(cid);
  IF dup <> 0 OR (m->>'connections')::int <> 4 OR (m->>'connections_after_checkin')::int <> 1 THEN RAISE EXCEPTION 'METRICS_TEST_FAILED dup=% %', dup, m; END IF;
  RAISE EXCEPTION 'METRICS_TEST_OK dup=% % (rolled back)', dup, m;
END $$;
