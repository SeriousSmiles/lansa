CREATE TABLE public.broadcast_email_log (
  campaign text NOT NULL,
  user_id uuid NOT NULL,
  email text NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (campaign, user_id)
);
GRANT ALL ON public.broadcast_email_log TO service_role;
ALTER TABLE public.broadcast_email_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "No app access to broadcast log" ON public.broadcast_email_log FOR ALL TO authenticated USING (false) WITH CHECK (false);