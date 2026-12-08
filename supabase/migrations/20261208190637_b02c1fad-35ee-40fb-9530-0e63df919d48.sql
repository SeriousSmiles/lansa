-- Mentors must not approve themselves or pick a paid plan without paying.
CREATE OR REPLACE FUNCTION public.guard_mentor_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Service role / database jobs (no signed-in user) and admins may change review fields.
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin'::app_role) THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.approval_status := 'pending';
    NEW.approved_at := NULL;
    NEW.approved_by := NULL;
    NEW.rejected_reason := NULL;
  ELSE
    NEW.user_id := OLD.user_id;
    NEW.approval_status := OLD.approval_status;
    NEW.approved_at := OLD.approved_at;
    NEW.approved_by := OLD.approved_by;
    NEW.rejected_reason := OLD.rejected_reason;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_mentor_profile() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_mentor_profile ON public.mentor_profiles;
CREATE TRIGGER guard_mentor_profile
BEFORE INSERT OR UPDATE ON public.mentor_profiles
FOR EACH ROW EXECUTE FUNCTION public.guard_mentor_profile();

DROP POLICY IF EXISTS "Mentors can update their own profile" ON public.mentor_profiles;
CREATE POLICY "Mentors can update their own profile" ON public.mentor_profiles
FOR UPDATE TO authenticated
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Mentors can insert their own subscription" ON public.mentor_subscriptions;
CREATE POLICY "Mentors can start on the free plan" ON public.mentor_subscriptions
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id AND tier = 'free' AND price_xcg = 0);