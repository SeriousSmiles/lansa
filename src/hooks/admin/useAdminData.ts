import { useCallback, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useUnifiedAuth } from '@/contexts/UnifiedAuthProvider';
import { useToast } from '@/hooks/use-toast';
import { EXPORTS, downloadCsv, exportFileName, toCsv, type ExportColumn, type ExportKind } from '@/lib/admin/adminExport';
import type { AdminMember, SegmentCell } from '@/lib/admin/adminModel';

export interface AdminOverview {
  generated_at: string;
  accounts: Record<'total' | 'with_profile' | 'without_profile' | 'unconfirmed' | 'onboarded' | 'visible' | 'new_7d' | 'new_30d' | 'active_7d' | 'active_30d' | 'job_seeker' | 'employer' | 'mentor' | 'not_set', number>;
  recency: Record<'d0_7' | 'd8_14' | 'd15_30' | 'd31_90' | 'd90_plus' | 'never', number>;
  segments: SegmentCell[];
  signups_weekly: { week: string; users: number }[];
  certification: {
    certified: number; verified: number; exams_started: number; exams_finished: number; exams_passed: number;
    people_attempted: number; avg_days_to_certify: number | null; by_sector: { sector: string; finished: number; passed: number }[];
  };
  marketplace: Record<'organizations' | 'organizations_with_members' | 'organizations_verified' | 'jobs' | 'jobs_open' | 'applications' | 'applications_pending' | 'interest_shown' | 'passes' | 'matches', number>;
  payments: { payment_type: string; status: string; currency: string; payments: number; amount_cents: number }[];
  events: Record<'events' | 'published' | 'registrations' | 'checked_in', number>;
  coach: Record<'replies_7d' | 'members_7d' | 'replies_all', number>;
  content: Record<'videos' | 'mentor_documents' | 'mentors' | 'mentors_pending' | 'posts' | 'resume_exports' | 'segment_emails_30d', number>;
  recent: { kind: string; label: string; at: string }[];
}

// The summaries are admin-only on the server; these calls fail for anyone else.
const rpc = (name: string, args?: Record<string, unknown>) => (supabase as any).rpc(name, args);

async function fetchDataset(kind: ExportKind) {
  const { data, error } = await rpc('admin_dataset', { p_kind: kind });
  if (error) throw error;
  return (data ?? []) as Record<string, unknown>[];
}

export function useAdminOverview() {
  const { user } = useUnifiedAuth();
  return useQuery({
    queryKey: ['admin-overview', user?.id],
    enabled: !!user?.id,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await rpc('admin_overview');
      if (error) throw error;
      return data as AdminOverview;
    },
  });
}

export function useAdminDataset<T = Record<string, unknown>>(kind: ExportKind, enabled = true) {
  const { user } = useUnifiedAuth();
  return useQuery({
    queryKey: ['admin-dataset', user?.id, kind],
    enabled: !!user?.id && enabled,
    staleTime: 60_000,
    queryFn: async () => (await fetchDataset(kind)) as T[],
  });
}

export const useAdminMembers = () => useAdminDataset<AdminMember>('users');

/** Downloads a CSV and records the export in the admin action log. */
export function useAdminExport() {
  const { user } = useUnifiedAuth();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  const finish = useCallback(async (name: string, file: string, rows: Record<string, unknown>[], columns: ExportColumn[]) => {
    if (!rows.length) {
      toast({ title: 'Nothing to export', description: `${name} has no rows yet.` });
      return;
    }
    downloadCsv(exportFileName(file), toCsv(rows, columns));
    toast({ title: `${name} exported`, description: `${rows.length} row${rows.length === 1 ? '' : 's'} saved as a CSV file.` });
    await rpc('log_admin_action', { p_action: 'export', p_metadata: { list: name, rows: rows.length } });
  }, [toast]);

  const exportList = useCallback(async (kind: ExportKind) => {
    setBusy(kind);
    try {
      const rows = await qc.fetchQuery({ queryKey: ['admin-dataset', user?.id, kind], queryFn: () => fetchDataset(kind), staleTime: 30_000 });
      await finish(EXPORTS[kind].label, EXPORTS[kind].file, rows, EXPORTS[kind].columns);
    } catch (e: any) {
      toast({ title: 'Export failed', description: e?.message || 'Please try again.', variant: 'destructive' });
    } finally {
      setBusy(null);
    }
  }, [qc, user?.id, finish, toast]);

  /** Export rows already on screen (a filtered list, for example). */
  const exportRows = useCallback(async (name: string, file: string, rows: Record<string, unknown>[], columns: ExportColumn[]) => {
    setBusy(file);
    try { await finish(name, file, rows, columns); } finally { setBusy(null); }
  }, [finish]);

  return { exportList, exportRows, busy };
}
