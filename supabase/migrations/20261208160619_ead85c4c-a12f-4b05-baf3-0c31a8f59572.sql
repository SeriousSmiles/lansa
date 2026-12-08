CREATE OR REPLACE FUNCTION public.check_mentor_document_limit(_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  current_tier public.subscription_tier;
  doc_count integer;
  max_docs integer;
BEGIN
  IF _user_id IS DISTINCT FROM auth.uid() THEN
    RETURN false;
  END IF;
  SELECT tier INTO current_tier FROM public.mentor_subscriptions
  WHERE user_id = _user_id AND is_active = true LIMIT 1;
  IF current_tier IS NULL THEN current_tier := 'free'; END IF;
  SELECT COUNT(*) INTO doc_count FROM public.mentor_documents WHERE mentor_id = _user_id;
  CASE current_tier
    WHEN 'free' THEN max_docs := 1;
    WHEN 'starter' THEN max_docs := 3;
    ELSE max_docs := 999999;
  END CASE;
  RETURN doc_count < max_docs;
END $$;

REVOKE EXECUTE ON FUNCTION public.check_mentor_document_limit(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_mentor_document_limit(uuid) TO authenticated, service_role;

DROP POLICY "Approved mentors can add documents" ON public.mentor_documents;
CREATE POLICY "Approved mentors can add documents" ON public.mentor_documents
  FOR INSERT TO authenticated
  WITH CHECK (
    mentor_id = auth.uid()
    AND file_path LIKE (auth.uid()::text || '/%')
    AND public.check_mentor_document_limit(auth.uid())
    AND EXISTS (SELECT 1 FROM public.mentor_profiles mp WHERE mp.user_id = auth.uid() AND mp.approval_status = 'approved')
  );