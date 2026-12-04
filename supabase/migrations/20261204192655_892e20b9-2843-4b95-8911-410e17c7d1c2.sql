CREATE TABLE public.event_journey_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  track text NOT NULL CHECK (track IN ('seeker','business')),
  last_step integer NOT NULL DEFAULT 0 CHECK (last_step BETWEEN 0 AND 3),
  prompt_seen_at timestamptz,
  started_at timestamptz,
  dismissed_at timestamptz,
  first_win_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, track)
);
GRANT SELECT, INSERT, UPDATE ON public.event_journey_progress TO authenticated;
GRANT ALL ON public.event_journey_progress TO service_role;
ALTER TABLE public.event_journey_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own journey read" ON public.event_journey_progress FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Own journey insert" ON public.event_journey_progress FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own journey update" ON public.event_journey_progress FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER event_journey_progress_updated BEFORE UPDATE ON public.event_journey_progress FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();