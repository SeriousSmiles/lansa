-- Run with the SQL tool; it always rolls back. Expects DISCOVER_TEST_OK.
-- Rule under test: employers only see people who are lansa_certified = true AND verified = true, have a name,
-- and were not already decided on in the same context; the skill filter and the limit apply in the database.
DO $$
DECLARE
  emp uuid := gen_random_uuid(); ok uuid := gen_random_uuid(); unverified uuid := gen_random_uuid();
  uncertified uuid := gen_random_uuid(); passed uuid := gen_random_uuid(); blank uuid := gen_random_uuid();
  jobctx uuid := gen_random_uuid(); ids uuid[]; got uuid[]; n int;
BEGIN
  ids := ARRAY[emp, ok, unverified, uncertified, passed, blank, jobctx];
  ALTER TABLE public.swipes DISABLE TRIGGER USER; -- never notify anyone in a test
  ALTER TABLE public.user_certifications DISABLE TRIGGER USER;
  INSERT INTO public.user_profiles_public (user_id, name, skills) VALUES
    (emp, 'Employer', ARRAY['Accounting']), (ok, 'Ok', ARRAY['Accounting']), (unverified, 'Unverified', ARRAY['Accounting']),
    (uncertified, 'Uncertified', ARRAY['Accounting']), (passed, 'Passed', ARRAY['Accounting']), (blank, '   ', ARRAY['Accounting']),
    (jobctx, 'Job context', ARRAY['Guest relations']);
  INSERT INTO public.user_certifications (user_id, lansa_certified, verified) VALUES
    (emp, true, true), (ok, true, true), (unverified, true, false), (uncertified, false, true), (passed, true, true), (blank, true, true), (jobctx, true, true);
  INSERT INTO public.swipes (swiper_user_id, target_user_id, direction, context) VALUES (emp, passed, 'left', 'employee'), (emp, jobctx, 'left', 'job');
  PERFORM set_config('request.jwt.claims', json_build_object('sub', emp, 'role', 'authenticated')::text, true);

  SELECT array_agg(user_id ORDER BY user_id) INTO got FROM public.discover_candidates('employee', NULL, 100, true) WHERE user_id = ANY(ids);
  IF got IS DISTINCT FROM (SELECT array_agg(x ORDER BY x) FROM unnest(ARRAY[ok, jobctx]) x) THEN RAISE EXCEPTION 'DISCOVER_TEST_FAILED certified+verified only: %', got; END IF;

  SELECT array_agg(user_id) INTO got FROM public.discover_candidates('employee', ARRAY['account'], 100, true) WHERE user_id = ANY(ids);
  IF got IS DISTINCT FROM ARRAY[ok] THEN RAISE EXCEPTION 'DISCOVER_TEST_FAILED skill filter: %', got; END IF;

  SELECT count(*) INTO n FROM public.discover_candidates('employee', ARRAY['no-such-skill-zz'], 100, true);
  IF n <> 0 THEN RAISE EXCEPTION 'DISCOVER_TEST_FAILED unmatched skill returned %', n; END IF;

  SELECT count(*) INTO n FROM public.discover_candidates('employee', NULL, 100, false) WHERE user_id IN (unverified, uncertified) AND is_certified = false;
  IF n <> 2 THEN RAISE EXCEPTION 'DISCOVER_TEST_FAILED uncertified flag: %', n; END IF;

  SELECT count(*) INTO n FROM public.discover_candidates('employee', NULL, 1, true);
  IF n <> 1 THEN RAISE EXCEPTION 'DISCOVER_TEST_FAILED limit: %', n; END IF;

  PERFORM set_config('request.jwt.claims', '', true);
  SELECT count(*) INTO n FROM public.discover_candidates('employee', NULL, 100, true);
  IF n <> 0 THEN RAISE EXCEPTION 'DISCOVER_TEST_FAILED signed out returned %', n; END IF;

  RAISE EXCEPTION 'DISCOVER_TEST_OK (rolled back)';
END $$;
