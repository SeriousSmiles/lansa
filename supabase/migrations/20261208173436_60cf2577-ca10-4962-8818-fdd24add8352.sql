CREATE TABLE public.ai_coach_signals (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  signal text NOT NULL CHECK (char_length(signal) <= 40),
  mentions integer NOT NULL DEFAULT 1 CHECK (mentions > 0),
  first_seen timestamptz NOT NULL DEFAULT now(),
  last_seen timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, signal)
);
GRANT SELECT ON public.ai_coach_signals TO authenticated;
GRANT ALL ON public.ai_coach_signals TO service_role;
ALTER TABLE public.ai_coach_signals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read their own coach signals" ON public.ai_coach_signals
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- Counts each label once per coach reply; labels only, never chat text.
CREATE OR REPLACE FUNCTION public.coach_note_signals(p_user uuid, p_signals text[]) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO public.ai_coach_signals (user_id, signal)
  SELECT p_user, s FROM (SELECT DISTINCT left(x, 40) AS s FROM unnest(p_signals) AS x WHERE x IS NOT NULL AND x <> '' LIMIT 3) t
  ON CONFLICT (user_id, signal) DO UPDATE
    SET mentions = public.ai_coach_signals.mentions + 1, last_seen = now()
$$;
REVOKE EXECUTE ON FUNCTION public.coach_note_signals(uuid, text[]) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.coach_note_signals(uuid, text[]) TO service_role;

CREATE TABLE public.candidate_dossiers (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  version text NOT NULL CHECK (char_length(version) <= 40),
  digest text NOT NULL CHECK (char_length(digest) <= 4000),
  facts jsonb NOT NULL DEFAULT '{}'::jsonb,
  mindset jsonb NOT NULL DEFAULT '[]'::jsonb,
  tags text[] NOT NULL DEFAULT '{}',
  built_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX candidate_dossiers_tags_idx ON public.candidate_dossiers USING gin (tags);
GRANT ALL ON public.candidate_dossiers TO service_role;
ALTER TABLE public.candidate_dossiers ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.match_summary_cache (
  employer_key uuid NOT NULL,
  candidate_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  cache_key text NOT NULL CHECK (char_length(cache_key) <= 80),
  summary text NOT NULL CHECK (char_length(summary) <= 1200),
  match_tier text NOT NULL CHECK (match_tier IN ('Promising','Good','Medium')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (employer_key, candidate_id)
);
GRANT ALL ON public.match_summary_cache TO service_role;
ALTER TABLE public.match_summary_cache ENABLE ROW LEVEL SECURITY;