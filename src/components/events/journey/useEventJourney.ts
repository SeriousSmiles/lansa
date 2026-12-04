import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useUnifiedAuth } from '@/contexts/UnifiedAuthProvider';
import { useAuthUid } from '@/hooks/useAuthUid';
import { buildBusinessJourney, buildSeekerJourney, journeyTrack, type Journey } from '@/lib/events/eventJourneyModel';

const db = supabase as any;
const len = (v: unknown) => (Array.isArray(v) ? v.length : 0);

async function loadJourney(uid: string, track: 'seeker' | 'business'): Promise<Journey> {
  if (track === 'seeker') {
    const [{ data: p }, { count }] = await Promise.all([
      db.from('user_profiles').select('name,title,cv_imported_at,experiences,education,skills,still_studying,professional_stage,is_public,certified').eq('user_id', uid).maybeSingle(),
      db.from('resume_exports').select('id', { count: 'exact', head: true }).eq('user_id', uid),
    ]);
    const isStudent = !!p?.still_studying || /student/i.test(p?.professional_stage || '');
    return buildSeekerJourney({
      hasBasics: !!p?.cv_imported_at || (!!p?.name && !!p?.title),
      isStudent,
      hasEvidence: isStudent ? len(p?.education) + len(p?.skills) > 0 : len(p?.experiences) > 0,
      hasExport: (count || 0) > 0,
      isPublic: !!p?.is_public,
      certified: !!p?.certified,
    });
  }
  const [{ data: conns }, { data: mem }] = await Promise.all([
    db.rpc('my_event_connections'),
    db.from('organization_memberships').select('organization_id').eq('user_id', uid).eq('is_active', true).limit(1).maybeSingle(),
  ]);
  const org = mem?.organization_id;
  let jobs = 0; let applicants = 0;
  if (org) {
    const [j, a] = await Promise.all([
      db.from('job_listings_v2').select('id', { count: 'exact', head: true }).eq('organization_id', org),
      db.from('job_applications_v2').select('id', { count: 'exact', head: true }).eq('organization_id', org),
    ]);
    jobs = j.count || 0; applicants = a.count || 0;
  }
  return buildBusinessJourney({ connections: len(conns), hasCompany: !!org, jobs, applicants });
}

/** Real-data journey plus the per-user progress row (dismiss, resume, measurement timestamps). */
export function useEventJourney() {
  const uid = useAuthUid();
  const { userType, hasCompletedOnboarding, loading } = useUnifiedAuth() as any;
  const track = journeyTrack(userType, !!hasCompletedOnboarding);
  const qc = useQueryClient();
  const dataTrack = track === 'setup' ? null : track;
  const journey = useQuery({ queryKey: ['event-journey', uid, track], queryFn: () => loadJourney(uid!, dataTrack!), enabled: !!uid && !!dataTrack && !loading, staleTime: 30_000 });
  const progressKey = ['event-journey', uid, track, 'progress'];
  const progress = useQuery({
    queryKey: progressKey, enabled: !!uid && !!dataTrack,
    queryFn: async () => (await db.from('event_journey_progress').select('*').eq('user_id', uid).eq('track', dataTrack).maybeSingle()).data,
  });
  const mark = useMutation({
    mutationFn: async (patch: Record<string, unknown>) => {
      if (!uid || !dataTrack) return;
      const { error } = await db.from('event_journey_progress').upsert({ user_id: uid, track: dataTrack, ...patch }, { onConflict: 'user_id,track' });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: progressKey }),
  });

  const j = journey.data;
  const row = progress.data;
  // Measurement: first win and completion are recorded once, from real data.
  useEffect(() => {
    if (!j || !progress.isFetched || !dataTrack) return;
    const patch: Record<string, unknown> = {};
    if (j.firstWin && !row?.first_win_at) patch.first_win_at = new Date().toISOString();
    if (!j.next && !row?.completed_at) patch.completed_at = new Date().toISOString();
    if (j.next && row && row.last_step !== j.doneCount && j.doneCount <= 3) patch.last_step = Math.min(j.doneCount, 3);
    if (Object.keys(patch).length && row) mark.mutate(patch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [j, row, progress.isFetched]);

  return { uid, track, journey: j, progress: row, isLoading: journey.isLoading || progress.isLoading, mark: (p: Record<string, unknown>) => mark.mutate(p) };
}
