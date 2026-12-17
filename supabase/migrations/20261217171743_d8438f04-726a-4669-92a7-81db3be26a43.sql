DROP POLICY "Members can read shared mentor documents" ON storage.objects;

CREATE POLICY "Members can read shared mentor documents"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'mentor-documents'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.has_role(auth.uid(), 'admin'::public.app_role)
      OR EXISTS (
        SELECT 1
        FROM public.mentor_documents d
        JOIN public.mentor_profiles mp ON mp.user_id = d.mentor_id
        WHERE d.file_path = objects.name
          AND d.is_published = true
          AND mp.approval_status = 'approved'
      )
    )
  );