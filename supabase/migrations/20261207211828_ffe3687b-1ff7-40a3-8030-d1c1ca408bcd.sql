CREATE TABLE public.resource_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  resource_slug text NOT NULL CHECK (resource_slug ~ '^[a-z0-9-]{1,80}$'),
  best_score integer NOT NULL DEFAULT 0 CHECK (best_score >= 0),
  total integer NOT NULL DEFAULT 0 CHECK (total >= 0),
  passed boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, resource_slug),
  CHECK (best_score <= total)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.resource_progress TO authenticated;
GRANT ALL ON public.resource_progress TO service_role;
ALTER TABLE public.resource_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read their own resource progress" ON public.resource_progress FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Members add their own resource progress" ON public.resource_progress FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Members update their own resource progress" ON public.resource_progress FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Members delete their own resource progress" ON public.resource_progress FOR DELETE TO authenticated USING (auth.uid() = user_id);