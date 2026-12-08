ALTER TABLE public.content_videos ADD COLUMN IF NOT EXISTS industry text, ADD COLUMN IF NOT EXISTS scenario text;

CREATE TABLE public.mentor_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL,
  description text,
  industry text,
  scenario text,
  file_path text NOT NULL UNIQUE,
  file_name text NOT NULL,
  file_size integer NOT NULL,
  file_kind text NOT NULL,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX mentor_documents_mentor_id_idx ON public.mentor_documents (mentor_id);
CREATE INDEX mentor_documents_published_idx ON public.mentor_documents (is_published, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.mentor_documents TO authenticated;
GRANT ALL ON public.mentor_documents TO service_role;

ALTER TABLE public.mentor_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view published mentor documents" ON public.mentor_documents
  FOR SELECT TO authenticated
  USING (is_published = true AND EXISTS (SELECT 1 FROM public.mentor_profiles mp WHERE mp.user_id = mentor_documents.mentor_id AND mp.approval_status = 'approved'));

CREATE POLICY "Mentors can view their own documents" ON public.mentor_documents
  FOR SELECT TO authenticated USING (mentor_id = auth.uid());

CREATE POLICY "Approved mentors can add documents" ON public.mentor_documents
  FOR INSERT TO authenticated
  WITH CHECK (
    mentor_id = auth.uid()
    AND file_path LIKE (auth.uid()::text || '/%')
    AND EXISTS (SELECT 1 FROM public.mentor_profiles mp WHERE mp.user_id = auth.uid() AND mp.approval_status = 'approved')
  );

CREATE POLICY "Mentors can update their own documents" ON public.mentor_documents
  FOR UPDATE TO authenticated
  USING (mentor_id = auth.uid())
  WITH CHECK (
    mentor_id = auth.uid()
    AND file_path LIKE (auth.uid()::text || '/%')
    AND (is_published = false OR EXISTS (SELECT 1 FROM public.mentor_profiles mp WHERE mp.user_id = auth.uid() AND mp.approval_status = 'approved'))
  );

CREATE POLICY "Mentors can delete their own documents" ON public.mentor_documents
  FOR DELETE TO authenticated USING (mentor_id = auth.uid());

CREATE POLICY "Admins can manage all mentor documents" ON public.mentor_documents
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE OR REPLACE FUNCTION public.prepare_mentor_document()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.title := btrim(NEW.title);
  NEW.description := NULLIF(btrim(COALESCE(NEW.description, '')), '');
  NEW.industry := NULLIF(btrim(COALESCE(NEW.industry, '')), '');
  NEW.scenario := NULLIF(btrim(COALESCE(NEW.scenario, '')), '');
  IF char_length(NEW.title) < 3 OR char_length(NEW.title) > 120 THEN
    RAISE EXCEPTION 'Title must be 3 to 120 characters';
  END IF;
  IF char_length(COALESCE(NEW.description, '')) > 600 THEN
    RAISE EXCEPTION 'Description must be 600 characters or fewer';
  END IF;
  IF NEW.file_size <= 0 OR NEW.file_size > 20971520 THEN
    RAISE EXCEPTION 'File must be 20 MB or smaller';
  END IF;
  IF NEW.file_kind NOT IN ('pdf', 'doc', 'slides', 'sheet') THEN
    RAISE EXCEPTION 'Unsupported file type';
  END IF;
  IF TG_OP = 'UPDATE' THEN
    NEW.file_path := OLD.file_path;
    NEW.mentor_id := OLD.mentor_id;
    NEW.created_at := OLD.created_at;
    NEW.updated_at := now();
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER prepare_mentor_document BEFORE INSERT OR UPDATE ON public.mentor_documents
  FOR EACH ROW EXECUTE FUNCTION public.prepare_mentor_document();

CREATE POLICY "Approved mentors can upload mentor documents" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'mentor-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND EXISTS (SELECT 1 FROM public.mentor_profiles mp WHERE mp.user_id = auth.uid() AND mp.approval_status = 'approved')
  );

CREATE POLICY "Members can read shared mentor documents" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'mentor-documents'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.has_role(auth.uid(), 'admin'::public.app_role)
      OR EXISTS (SELECT 1 FROM public.mentor_documents d WHERE d.file_path = objects.name AND d.is_published = true)
    )
  );

CREATE POLICY "Mentors can delete their own mentor documents" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'mentor-documents'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.has_role(auth.uid(), 'admin'::public.app_role))
  );