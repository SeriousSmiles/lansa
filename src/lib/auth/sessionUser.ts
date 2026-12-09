import { supabase } from "@/integrations/supabase/client";

/**
 * The signed-in user from the locally stored session (no network roundtrip
 * unless the token needs refreshing). Same result shape as
 * `supabase.auth.getUser()`, so callers can swap it in directly.
 *
 * Use it wherever the id only scopes a query: the database still enforces
 * access with the request's token. Keep `auth.getUser()` for flows that must
 * confirm the account with the server (password recovery, account changes).
 */
export async function getSessionUser() {
  const { data, error } = await supabase.auth.getSession();
  return { data: { user: data.session?.user ?? null }, error };
}
