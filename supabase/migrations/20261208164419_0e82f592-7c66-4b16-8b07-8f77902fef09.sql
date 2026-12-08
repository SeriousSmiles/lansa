CREATE TABLE public.ai_coach_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role text NOT NULL CHECK (role IN ('user','assistant')),
  content text NOT NULL CHECK (char_length(content) <= 8000),
  blocks jsonb NOT NULL DEFAULT '[]'::jsonb,
  quick_replies jsonb NOT NULL DEFAULT '[]'::jsonb,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ai_coach_messages_user_idx ON public.ai_coach_messages (user_id, created_at);
GRANT SELECT ON public.ai_coach_messages TO authenticated;
GRANT ALL ON public.ai_coach_messages TO service_role;
ALTER TABLE public.ai_coach_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read their own coach messages" ON public.ai_coach_messages
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.ai_coach_usage (
  user_id uuid NOT NULL,
  usage_date date NOT NULL,
  replies integer NOT NULL DEFAULT 0 CHECK (replies >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, usage_date)
);
GRANT SELECT ON public.ai_coach_usage TO authenticated;
GRANT ALL ON public.ai_coach_usage TO service_role;
ALTER TABLE public.ai_coach_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read their own coach usage" ON public.ai_coach_usage
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.ai_coach_topic_stats (
  topic text NOT NULL CHECK (char_length(topic) <= 40),
  usage_date date NOT NULL,
  mentions integer NOT NULL DEFAULT 0,
  PRIMARY KEY (topic, usage_date)
);
GRANT ALL ON public.ai_coach_topic_stats TO service_role;
ALTER TABLE public.ai_coach_topic_stats ENABLE ROW LEVEL SECURITY;

-- The coach's day follows Curaçao, where members live.
CREATE OR REPLACE FUNCTION public.coach_today() RETURNS date
LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT (now() AT TIME ZONE 'America/Curacao')::date
$$;

-- Counts one reply against the member's day; returns the new count, or -1 at the limit.
CREATE OR REPLACE FUNCTION public.coach_claim_reply(p_user uuid, p_limit integer) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v integer;
BEGIN
  INSERT INTO public.ai_coach_usage (user_id, usage_date, replies)
  VALUES (p_user, public.coach_today(), 1)
  ON CONFLICT (user_id, usage_date) DO UPDATE
    SET replies = public.ai_coach_usage.replies + 1, updated_at = now()
    WHERE public.ai_coach_usage.replies < p_limit
  RETURNING replies INTO v;
  RETURN COALESCE(v, -1);
END $$;

CREATE OR REPLACE FUNCTION public.coach_refund_reply(p_user uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.ai_coach_usage SET replies = GREATEST(replies - 1, 0), updated_at = now()
  WHERE user_id = p_user AND usage_date = public.coach_today()
$$;

CREATE OR REPLACE FUNCTION public.coach_note_topic(p_topic text) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO public.ai_coach_topic_stats (topic, usage_date, mentions)
  VALUES (left(p_topic, 40), public.coach_today(), 1)
  ON CONFLICT (topic, usage_date) DO UPDATE SET mentions = public.ai_coach_topic_stats.mentions + 1
$$;

REVOKE EXECUTE ON FUNCTION public.coach_claim_reply(uuid, integer) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.coach_refund_reply(uuid) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.coach_note_topic(text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.coach_claim_reply(uuid, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.coach_refund_reply(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.coach_note_topic(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.coach_today() TO authenticated, service_role;