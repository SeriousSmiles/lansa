import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/UnifiedAuthProvider';
import { mergeAttempt, type ProgressRecord } from '@/lib/resources/resourceModel';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
export type ProgressMap = Record<string, ProgressRecord>;

/** The signed-in member's saved practice results, keyed by resource slug. */
export function useResourceProgress() {
  const { user } = useAuth();
  const uid = user?.id as string | undefined;
  const qc = useQueryClient();
  const key = ['resource-progress', uid];

  const query = useQuery<ProgressMap>({
    queryKey: key,
    enabled: !!uid,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await db.from('resource_progress').select('resource_slug,best_score,total,passed,completed_at').eq('user_id', uid);
      if (error) throw error;
      const map: ProgressMap = {};
      for (const row of data ?? []) map[row.resource_slug] = row;
      return map;
    },
  });

  const save = useMutation({
    mutationFn: async ({ slug, score, total }: { slug: string; score: number; total: number }) => {
      if (!uid) throw new Error('Not signed in');
      const next = mergeAttempt(query.data?.[slug], score, total, new Date().toISOString());
      const { error } = await db.from('resource_progress').upsert(
        { user_id: uid, resource_slug: slug, ...next, updated_at: new Date().toISOString() },
        { onConflict: 'user_id,resource_slug' },
      );
      if (error) throw error;
      return { slug, next };
    },
    onSuccess: ({ slug, next }) => qc.setQueryData<ProgressMap>(key, (old) => ({ ...(old ?? {}), [slug]: next })),
  });

  return { progress: query.data, known: query.isSuccess, save };
}
