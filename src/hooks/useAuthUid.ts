import { useUnifiedAuth } from '@/contexts/UnifiedAuthProvider';

/** Current signed-in user id; include it in every private React Query key so shared phones never show another person's data. */
export function useAuthUid(): string | null {
  const { session } = useUnifiedAuth();
  return session?.user?.id ?? null;
}
