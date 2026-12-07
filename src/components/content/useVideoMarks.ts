import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/UnifiedAuthProvider';
import type { MarkMap, VideoMark } from './contentLibraryModel';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

/** The signed-in member's saved and watched videos. Changes show at once and roll back if saving fails. */
export function useVideoMarks() {
  const { user } = useAuth();
  const uid = user?.id as string | undefined;
  const qc = useQueryClient();
  const key = ['content-video-marks', uid];

  const query = useQuery<MarkMap>({
    queryKey: key,
    enabled: !!uid,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await db.from('content_video_marks').select('video_id,saved,watched').eq('user_id', uid);
      if (error) throw error;
      const map: MarkMap = {};
      for (const r of data ?? []) map[r.video_id] = { saved: r.saved, watched: r.watched };
      return map;
    },
  });

  const set = useMutation({
    mutationFn: async ({ videoId, patch }: { videoId: string; patch: Partial<VideoMark> }) => {
      if (!uid) throw new Error('Not signed in');
      const next = { saved: false, watched: false, ...(qc.getQueryData<MarkMap>(key)?.[videoId] ?? {}), ...patch };
      const { error } = await db.from('content_video_marks').upsert(
        { user_id: uid, video_id: videoId, ...next, updated_at: new Date().toISOString() }, { onConflict: 'user_id,video_id' });
      if (error) throw error;
    },
    onMutate: async ({ videoId, patch }) => {
      await qc.cancelQueries({ queryKey: key });
      const before = qc.getQueryData<MarkMap>(key);
      qc.setQueryData<MarkMap>(key, (old) => ({ ...(old ?? {}), [videoId]: { saved: false, watched: false, ...(old?.[videoId] ?? {}), ...patch } }));
      return { before };
    },
    onError: (_e, _v, ctx) => qc.setQueryData(key, ctx?.before),
  });

  return { marks: query.data ?? {}, canMark: !!uid, set };
}
