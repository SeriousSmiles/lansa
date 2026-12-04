ALTER TABLE public.career_posts ADD COLUMN image_path text, ADD COLUMN image_ratio text;
CREATE OR REPLACE FUNCTION public.guard_career_post_image() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NEW.image_path IS NULL THEN
   NEW.image_ratio := NULL;
 ELSE
   IF NEW.image_ratio IS NULL OR NEW.image_ratio NOT IN ('square','portrait','landscape') THEN RAISE EXCEPTION 'Choose a valid picture ratio'; END IF;
   IF NEW.image_path !~ ('^' || NEW.author_id::text || '/[a-f0-9-]+\.webp$') OR NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id='career-post-images' AND o.name=NEW.image_path AND o.owner_id=NEW.author_id::text) THEN RAISE EXCEPTION 'Picture must belong to the post author'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER zz_guard_career_post_image BEFORE INSERT OR UPDATE ON public.career_posts FOR EACH ROW EXECUTE FUNCTION public.guard_career_post_image();
CREATE POLICY "Authors upload career pictures" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='career-post-images' AND (storage.foldername(name))[1]=auth.uid()::text AND owner_id=auth.uid()::text);
CREATE POLICY "Members view attached career pictures" ON storage.objects FOR SELECT TO authenticated USING (bucket_id='career-post-images' AND (owner_id=auth.uid()::text OR EXISTS (SELECT 1 FROM public.career_posts p WHERE p.image_path=objects.name)));
CREATE POLICY "Authors remove career pictures" ON storage.objects FOR DELETE TO authenticated USING (bucket_id='career-post-images' AND owner_id=auth.uid()::text AND (storage.foldername(name))[1]=auth.uid()::text);
CREATE OR REPLACE FUNCTION public.career_author_photos(p_authors uuid[]) RETURNS TABLE(author_id uuid, photo_url text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT DISTINCT p.user_id, p.profile_image FROM public.user_profiles p WHERE auth.uid() IS NOT NULL AND p.user_id = ANY(p_authors[1:50]) AND EXISTS (SELECT 1 FROM public.career_posts c WHERE c.author_id=p.user_id);
$$;
REVOKE ALL ON FUNCTION public.career_author_photos(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.career_author_photos(uuid[]) TO authenticated, service_role;