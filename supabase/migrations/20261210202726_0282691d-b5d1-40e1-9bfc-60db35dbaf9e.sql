CREATE TABLE public.email_suppressions (
  email text NOT NULL,
  scope text NOT NULL DEFAULT 'marketing',
  source text NOT NULL DEFAULT 'unsubscribe_link',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (email, scope),
  CONSTRAINT email_suppressions_email_lower CHECK (email = lower(btrim(email)) AND email <> '')
);
GRANT ALL ON public.email_suppressions TO service_role;
ALTER TABLE public.email_suppressions ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.email_suppressions IS 'Addresses opted out of marketing mail. Server only (no policies on purpose). Transactional mail never reads it.';

CREATE TABLE public.email_marketing_consents (
  user_id uuid PRIMARY KEY,
  email text NOT NULL,
  wording text NOT NULL,
  source text NOT NULL,
  consented_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT email_marketing_consents_email_lower CHECK (email = lower(btrim(email)) AND email <> ''),
  CONSTRAINT email_marketing_consents_wording CHECK (btrim(wording) <> '' AND btrim(source) <> '')
);
GRANT ALL ON public.email_marketing_consents TO service_role;
ALTER TABLE public.email_marketing_consents ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.email_marketing_consents IS 'Explicit newsletter opt-ins, one per member, bound to the address that agreed. Server only (no policies on purpose). Never backfill from profiles.';