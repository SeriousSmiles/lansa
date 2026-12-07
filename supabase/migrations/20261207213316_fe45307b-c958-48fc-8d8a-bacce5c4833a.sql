CREATE TABLE public.content_video_marks (
  user_id uuid NOT NULL,
  video_id uuid NOT NULL REFERENCES public.content_videos(id) ON DELETE CASCADE,
  saved boolean NOT NULL DEFAULT false,
  watched boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, video_id)
);
CREATE INDEX content_video_marks_video_id_idx ON public.content_video_marks (video_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.content_video_marks TO authenticated;
GRANT ALL ON public.content_video_marks TO service_role;
ALTER TABLE public.content_video_marks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read their own video marks" ON public.content_video_marks FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Members add their own video marks" ON public.content_video_marks FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Members update their own video marks" ON public.content_video_marks FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Members delete their own video marks" ON public.content_video_marks FOR DELETE TO authenticated USING (auth.uid() = user_id);