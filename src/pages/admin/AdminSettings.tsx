import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAdminExport } from '@/hooks/admin/useAdminData';
import { AdminEmpty, AdminError, AdminLoading, AdminPanel, AdminPill, AdminTable, ExportButton, type AdminColumn } from '@/components/admin/adminUi';
import { EXPORTS, type ExportKind } from '@/lib/admin/adminExport';
import { formatStamp } from '@/lib/admin/adminModel';

interface LogRow { id: number; action: string; who: string; details: string; created_at: string }

const ACTION: Record<string, string> = {
  export: 'Exported a list', bulk_update_users: 'Changed members', bulk_delete_users: 'Deleted member profiles',
};
const actionLabel = (a: string) => ACTION[a] ?? a.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
function details(meta: any): string {
  if (!meta || typeof meta !== 'object') return '';
  if (meta.list) return `${meta.list}, ${meta.rows ?? 0} rows`;
  const parts: string[] = [];
  if (typeof meta.count === 'number') parts.push(`${meta.count} member${meta.count === 1 ? '' : 's'}`);
  if (meta.updates?.color_admin !== undefined) parts.push(meta.updates.color_admin ? `segment set to ${meta.updates.color_admin}` : 'segment cleared');
  if (meta.updates?.intent) parts.push(`intent set to ${String(meta.updates.intent).replace(/_/g, ' ')}`);
  return parts.join(', ');
}

const logColumns: AdminColumn<LogRow>[] = [
  { header: 'What', cell: (l) => <strong>{actionLabel(l.action)}</strong> },
  { header: 'Details', cell: (l) => l.details || '–' },
  { header: 'By', cell: (l) => l.who },
  { header: 'When', cell: (l) => formatStamp(l.created_at) },
];

export default function AdminSettings() {
  const { exportRows } = useAdminExport();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: async () => {
      const [roles, log] = await Promise.all([
        supabase.from('user_roles').select('user_id').eq('role', 'admin'),
        supabase.from('admin_actions_log').select('id, admin_id, action, metadata, created_at').order('created_at', { ascending: false }).limit(200),
      ]);
      if (roles.error) throw roles.error;
      if (log.error) throw log.error;
      const ids = [...new Set([...(roles.data ?? []).map((r) => r.user_id), ...(log.data ?? []).map((l) => l.admin_id)])].filter(Boolean) as string[];
      const { data: profiles } = ids.length ? await supabase.from('user_profiles').select('user_id, name, email').in('user_id', ids) : { data: [] as any[] };
      const person = new Map((profiles ?? []).map((p: any) => [p.user_id, p]));
      return {
        admins: (roles.data ?? []).map((r) => ({ id: r.user_id, name: person.get(r.user_id)?.name || 'No name yet', email: person.get(r.user_id)?.email || '' })),
        log: (log.data ?? []).map((l): LogRow => ({ id: l.id, action: l.action, who: person.get(l.admin_id)?.name || person.get(l.admin_id)?.email || 'An admin', details: details(l.metadata), created_at: l.created_at })),
      };
    },
  });

  if (isLoading) return <AdminLoading />;
  if (error || !data) return <AdminError error={error} onRetry={() => refetch()} />;

  return (
    <>
      <AdminPanel title="Admins" description="People who can open this admin area.">
        <ul className="ad-feed">
          {data.admins.map((a) => (
            <li key={a.id}><p>{a.name}<small>{a.email}</small></p><AdminPill tone="blue">Admin</AdminPill></li>
          ))}
        </ul>
      </AdminPanel>

      <AdminPanel title="Exports" description="Download any list as a CSV file that opens in Excel or Google Sheets.">
        <ul className="ad-feed">
          {(Object.keys(EXPORTS) as ExportKind[]).map((kind) => (
            <li key={kind}><p>{EXPORTS[kind].label}<small>{EXPORTS[kind].about}</small></p><ExportButton kind={kind} /></li>
          ))}
        </ul>
      </AdminPanel>

      <AdminPanel flush title="Admin action log" description="The last 200 things admins did here, including every export."
        action={
          <Button variant="pill-white" size="sm" onClick={() => exportRows('Admin action log', 'lansa-admin-log', data.log as unknown as Record<string, unknown>[], [
            { key: 'action', header: 'What' }, { key: 'details', header: 'Details' }, { key: 'who', header: 'By' }, { key: 'created_at', header: 'When', as: 'date' },
          ])}><Download className="h-4 w-4" />Export CSV</Button>
        }>
        <AdminTable columns={logColumns} rows={data.log} keyOf={(l) => String(l.id)} empty={<AdminEmpty title="Nothing logged yet" />} />
      </AdminPanel>
    </>
  );
}
