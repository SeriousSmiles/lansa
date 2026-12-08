import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAdminDataset, useAdminOverview } from '@/hooks/admin/useAdminData';
import { AdminEmpty, AdminError, AdminLoading, AdminPanel, AdminPill, AdminStat, AdminTable, ExportButton, type AdminColumn } from '@/components/admin/adminUi';
import { formatDay, formatMoney, pct } from '@/lib/admin/adminModel';

interface PaymentRow { id: string; name: string | null; email: string | null; payment_type: string; amount: number; currency: string; status: string; provider: string | null; created_at: string; completed_at: string | null }

const TYPE_LABEL: Record<string, string> = { certification_exam: 'Certification exam', employer_subscription: 'Employer plan', mentor_subscription: 'Mentor plan' };
const typeLabel = (t: string) => TYPE_LABEL[t] ?? t.replace(/_/g, ' ').replace(/^./, (ch) => ch.toUpperCase());

const columns: AdminColumn<PaymentRow>[] = [
  { header: 'Paid by', cell: (p) => <><strong>{p.name || 'Deleted account'}</strong><small>{p.email}</small></> },
  { header: 'For', cell: (p) => typeLabel(p.payment_type) },
  { header: 'Amount', num: true, cell: (p) => `${p.currency} ${Number(p.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}` },
  { header: 'Status', cell: (p) => p.status === 'completed' ? <AdminPill tone="lagoon">Completed</AdminPill> : <AdminPill tone="mango">{typeLabel(p.status)}</AdminPill> },
  { header: 'Through', cell: (p) => p.provider ? typeLabel(p.provider) : '–' },
  { header: 'Date', cell: (p) => formatDay(p.completed_at ?? p.created_at) },
];

export default function AdminPricing() {
  const overview = useAdminOverview();
  const payments = useAdminDataset<PaymentRow>('payments');
  const wall = useQuery({
    queryKey: ['admin-pricing-wall'],
    queryFn: async () => {
      const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
      const { data, error } = await supabase.from('pricing_wall_events').select('outcome, created_at').gte('created_at', since);
      if (error) throw error;
      const count = (o: string) => (data ?? []).filter((e) => e.outcome === o).length;
      return { total: data?.length ?? 0, fired: count('fired'), opened: count('info_opened'), paid: count('paid'), dismissed: count('dismissed'), ignored: count('ignored') };
    },
  });

  if (overview.isLoading) return <AdminLoading />;
  if (overview.error || !overview.data) return <AdminError error={overview.error} onRetry={() => overview.refetch()} />;

  const groups = overview.data.payments;
  const done = groups.filter((g) => g.status === 'completed');
  const currency = done[0]?.currency ?? 'XCG';
  const collected = done.reduce((n, g) => n + g.amount_cents, 0);
  const open = groups.filter((g) => g.status !== 'completed').reduce((n, g) => n + g.payments, 0);
  const w = wall.data;

  return (
    <>
      <div className="ad-stats">
        <AdminStat label="Collected" value={formatMoney(collected, currency)} hint={`${done.reduce((n, g) => n + g.payments, 0)} completed payments, all time`} />
        {done.map((g) => (
          <AdminStat key={g.payment_type} label={typeLabel(g.payment_type)} value={formatMoney(g.amount_cents, g.currency)} hint={`${g.payments} payment${g.payments === 1 ? '' : 's'}`} />
        ))}
        <AdminStat label="Not completed" value={open} hint="Started but never finished" tone={open ? 'mango' : undefined} />
      </div>

      <AdminPanel flush title="Payments" description="Every payment recorded, newest first." action={<ExportButton kind="payments" />}>
        {payments.error ? <AdminEmpty title="Payments could not be loaded">Please refresh the page.</AdminEmpty>
          : <AdminTable columns={columns} rows={payments.data ?? []} keyOf={(p) => p.id}
              empty={<AdminEmpty title={payments.isLoading ? 'Loading payments…' : 'No payments yet'} />} />}
      </AdminPanel>

      <AdminPanel title="Certification price screen" description="How members reacted when they were shown the exam fee, last 30 days.">
        {!w || w.total === 0 ? (
          <AdminEmpty title="Nobody has seen the price screen in the last 30 days">
            Certification is free right now, so the price screen is switched off. These numbers return when the fee does.
          </AdminEmpty>
        ) : (
          <div className="ad-stats">
            <AdminStat label="Shown" value={w.fired} />
            <AdminStat label="Opened the details" value={w.opened} />
            <AdminStat label="Paid" value={w.paid} hint={`${pct(w.paid, w.fired)}% of those shown`} tone="lagoon" />
            <AdminStat label="Closed it" value={w.dismissed + w.ignored} tone="mango" />
          </div>
        )}
      </AdminPanel>
    </>
  );
}
