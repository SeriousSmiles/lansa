/** Presentation only: the /admin Guard and server policies remain authoritative. */
export function adminAccessDestination({ isAuthenticated, isAdmin, loading }: { isAuthenticated: boolean; isAdmin: boolean; loading: boolean }): '/admin' | null {
  return isAuthenticated && isAdmin && !loading ? '/admin' : null;
}