import { useMemo } from 'react';
import { useAdminDataset } from '@/hooks/admin/useAdminData';
import { AdminEmpty, AdminError, AdminLoading, AdminPanel, AdminTable, ExportButton, SegmentPill, type AdminColumn } from '@/components/admin/adminUi';
import { SEGMENTS, formatDay, formatStamp, weeklySegmentChanges, type SegmentChange, type SegmentKey } from '@/lib/admin/adminModel';

interface Snapshot { snapshot_date: string; user_type: string; segment: string; users: number }
interface Change extends SegmentChange { id: string; name: string | null; email: string | null }
type DayRow = { date: string; total: number } & Record<SegmentKey, number>;

const dayColumns: AdminColumn<DayRow>[] = [
  { header: 'Date', cell: (d) => <strong>{formatDay(`${d.date}T12:00:00Z`)}</strong> },
  ...SEGMENTS.map((s): AdminColumn<DayRow> => ({ header: s.label, num: true, cell: (d) => d[s.key] })),
  { header: 'Total', num: true, cell: (d) => <strong>{d.total}</strong> },
];
const weekColumns: AdminColumn<ReturnType<typeof weeklySegmentChanges>[number]>[] = [
  { header: 'Week of', cell: (w) => <strong>{formatDay(`${w.week}T12:00:00Z`)}</strong> },
  { header: 'Changes', num: true, cell: (w) => w.changes },
  { header: 'Became Drifting', num: true, cell: (w) => w.to_drifting },
  { header: 'Came back from Drifting', num: true, cell: (w) => w.recovered },
  { header: 'Moved up', num: true, cell: (w) => w.improved },
];
const changeColumns: AdminColumn<Change>[] = [
  { header: 'Member', cell: (c) => <><strong>{c.name || 'Deleted account'}</strong><small>{c.email}</small></> },
  { header: 'From', cell: (c) => <SegmentPill segment={c.old_segment} /> },
  { header: 'To', cell: (c) => <SegmentPill segment={c.new_segment} /> },
  { header: 'When', cell: (c) => formatStamp(c.email_sent_at) },
];

export default function AdminHistorical() {
  const snapshots = useAdminDataset<Snapshot>('segment_snapshots');
  const changes = useAdminDataset<Change>('segment_changes');

  const days = useMemo(() => {
    const byDate = new Map<string, DayRow>();
    for (const s of snapshots.data ?? []) {
      const row = byDate.get(s.snapshot_date) ?? { date: s.snapshot_date, total: 0, purple: 0, green: 0, orange: 0, red: 0 };
      if (s.segment in row && s.segment !== 'date' && s.segment !== 'total') row[s.segment as SegmentKey] += s.users;
      row.total += s.users;
      byDate.set(s.snapshot_date, row);
    }
    return [...byDate.values()].sort((a, b) => b.date.localeCompare(a.date));
  }, [snapshots.data]);
  const weeks = useMemo(() => weeklySegmentChanges(changes.data ?? []), [changes.data]);

  if (snapshots.isLoading || changes.isLoading) return <AdminLoading />;
  if (snapshots.error || changes.error) return <AdminError error={snapshots.error ?? changes.error} onRetry={() => { snapshots.refetch(); changes.refetch(); }} />;

  const first = days[days.length - 1]?.date;

  return (
    <>
      <AdminPanel flush title="Daily segment counts"
        description={first ? `Counted automatically every night since ${formatDay(`${first}T12:00:00Z`)}. The export also splits each day by account type.` : 'Counted automatically every night.'}
        action={<ExportButton kind="segment_snapshots" />}>
        <AdminTable columns={dayColumns} rows={days} keyOf={(d) => d.date}
          empty={<AdminEmpty title="No daily counts yet">The first count is taken tonight.</AdminEmpty>} />
      </AdminPanel>

      <AdminPanel flush title="Segment changes by week" description="A change is recorded when the member was emailed about moving segment."
        action={<ExportButton kind="segment_changes" />}>
        <AdminTable columns={weekColumns} rows={weeks} keyOf={(w) => w.week}
          empty={<AdminEmpty title="No segment changes recorded yet" />} />
      </AdminPanel>

      <AdminPanel flush title="Latest changes" description="The 50 most recent. The export has all of them.">
        <AdminTable columns={changeColumns} rows={(changes.data ?? []).slice(0, 50)} keyOf={(c) => c.id}
          empty={<AdminEmpty title="No segment changes recorded yet" />} />
      </AdminPanel>
    </>
  );
}
