GRANT UPDATE, DELETE ON public.swipes TO authenticated;

DROP POLICY IF EXISTS "swipes_update_own_job" ON public.swipes;
CREATE POLICY "swipes_update_own_job"
  ON public.swipes
  FOR UPDATE
  TO authenticated
  USING (swiper_user_id = auth.uid() AND context = 'job'::public.match_context)
  WITH CHECK (swiper_user_id = auth.uid() AND context = 'job'::public.match_context);

DROP POLICY IF EXISTS "swipes_delete_own_job" ON public.swipes;
CREATE POLICY "swipes_delete_own_job"
  ON public.swipes
  FOR DELETE
  TO authenticated
  USING (swiper_user_id = auth.uid() AND context = 'job'::public.match_context);