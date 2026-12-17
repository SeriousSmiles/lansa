-- Transactional RLS regression test. All synthetic rows roll back.
BEGIN;

INSERT INTO public.mentor_profiles (user_id, display_name, approval_status)
VALUES
  ('11111111-1111-4111-8111-111111111111', 'Approved test mentor', 'approved'),
  ('22222222-2222-4222-8222-222222222222', 'Rejected test mentor', 'rejected');

INSERT INTO public.mentor_documents
  (mentor_id, title, file_path, file_name, file_size, file_kind, is_published)
VALUES
  ('11111111-1111-4111-8111-111111111111', 'Approved publication', '11111111-1111-4111-8111-111111111111/rls-approved.pdf', 'approved.pdf', 100, 'pdf', true),
  ('11111111-1111-4111-8111-111111111111', 'Private draft', '11111111-1111-4111-8111-111111111111/rls-draft.pdf', 'draft.pdf', 100, 'pdf', false),
  ('22222222-2222-4222-8222-222222222222', 'Withdrawn publication', '22222222-2222-4222-8222-222222222222/rls-rejected.pdf', 'rejected.pdf', 100, 'pdf', true);

INSERT INTO storage.objects (bucket_id, name, owner, owner_id)
VALUES
  ('mentor-documents', '11111111-1111-4111-8111-111111111111/rls-approved.pdf', '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111'),
  ('mentor-documents', '11111111-1111-4111-8111-111111111111/rls-draft.pdf', '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111'),
  ('mentor-documents', '22222222-2222-4222-8222-222222222222/rls-rejected.pdf', '22222222-2222-4222-8222-222222222222', '22222222-2222-4222-8222-222222222222');

SET LOCAL ROLE authenticated;
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}',
  true
);

DO $test$
DECLARE visible_count integer;
BEGIN
  SELECT count(*) INTO visible_count
  FROM storage.objects
  WHERE bucket_id = 'mentor-documents'
    AND name IN (
      '11111111-1111-4111-8111-111111111111/rls-approved.pdf',
      '11111111-1111-4111-8111-111111111111/rls-draft.pdf',
      '22222222-2222-4222-8222-222222222222/rls-rejected.pdf'
    );
  IF visible_count <> 1 THEN
    RAISE EXCEPTION 'Another member must see only the approved publication; saw % files', visible_count;
  END IF;
END
$test$;

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);

DO $test$
DECLARE visible_count integer;
BEGIN
  SELECT count(*) INTO visible_count
  FROM storage.objects
  WHERE bucket_id = 'mentor-documents'
    AND name LIKE '11111111-1111-4111-8111-111111111111/rls-%';
  IF visible_count <> 2 THEN
    RAISE EXCEPTION 'The owner must see their draft and publication; saw % files', visible_count;
  END IF;
END
$test$;

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',
  true
);

DO $test$
DECLARE visible_count integer;
BEGIN
  SELECT count(*) INTO visible_count
  FROM storage.objects
  WHERE bucket_id = 'mentor-documents'
    AND name = '22222222-2222-4222-8222-222222222222/rls-rejected.pdf';
  IF visible_count <> 1 THEN
    RAISE EXCEPTION 'The owner must retain access to their own file; saw % files', visible_count;
  END IF;
END
$test$;

ROLLBACK;
