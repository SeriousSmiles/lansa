import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { useAdminDataset } from '@/hooks/admin/useAdminData';
import { AdminEmpty, AdminError, AdminLoading, AdminPanel, AdminPill, AdminStat, AdminTable, ExportButton, type AdminColumn } from '@/components/admin/adminUi';
import { formatDay } from '@/lib/admin/adminModel';

interface OrgRow {
  id: string; name: string; industry: string | null; size_range: string | null; city: string | null; country: string | null; website: string | null;
  plan_type: string | null; verification_status: string | null; is_active: boolean; created_at: string; members: number;
  contact_email: string | null; jobs: number; jobs_open: number; applications: number;
}
interface JobRow { id: string; title: string; organization: string | null; category: string | null; location: string | null; open: boolean; posted_at: string | null; applications: number }

const orgColumns: AdminColumn<OrgRow>[] = [
  { header: 'Company', cell: (o) => <><strong>{o.name}</strong><small>{[o.industry, o.city].filter(Boolean).join(' · ') || 'No details added'}</small></> },
  { header: 'Contact', cell: (o) => o.contact_email ?? <span className="text-muted-foreground">No team member</span> },
  { header: 'Team', num: true, cell: (o) => o.members },
  { header: 'Open jobs', num: true, cell: (o) => <>{o.jobs_open}{o.jobs > o.jobs_open ? <small>{o.jobs} posted</small> : null}</> },
  { header: 'Applications', num: true, cell: (o) => o.applications },
  { header: 'Status', cell: (o) => !o.is_active ? <AdminPill quiet>Inactive</AdminPill>
      : o.verification_status === 'verified' ? <AdminPill tone="lagoon">Verified</AdminPill>
      : o.members === 0 ? <AdminPill tone="coral">Empty</AdminPill> : <AdminPill tone="mango">Not verified</AdminPill> },
  { header: 'Created', cell: (o) => formatDay(o.created_at) },
];
const jobColumns: AdminColumn<JobRow>[] = [
  { header: 'Job', cell: (j) => <><strong>{j.title}</strong><small>{[j.category, j.location].filter(Boolean).join(' · ')}</small></> },
  { header: 'Company', cell: (j) => j.organization ?? '–' },
  { header: 'Applications', num: true, cell: (j) => j.applications },
  { header: 'Status', cell: (j) => j.open ? <AdminPill tone="lagoon">Open</AdminPill> : <AdminPill quiet>Closed</AdminPill> },
  { header: 'Posted', cell: (j) => formatDay(j.posted_at) },
];

export default function AdminOrganizations() {
  const orgs = useAdminDataset<OrgRow>('organizations');
  const jobs = useAdminDataset<JobRow>('jobs');
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const all = orgs.data ?? [];
    return needle ? all.filter((o) => [o.name, o.industry, o.city, o.contact_email].some((v) => (v || '').toLowerCase().includes(needle))) : all;
  }, [orgs.data, q]);

  if (orgs.isLoading) return <AdminLoading />;
  if (orgs.error) return <AdminError error={orgs.error} onRetry={() => orgs.refetch()} />;
  const all = orgs.data ?? [];
  const sum = (f: (o: OrgRow) => number) => all.reduce((n, o) => n + f(o), 0);

  return (
    <>
      <div className="ad-stats">
        <AdminStat label="Companies" value={all.length} hint={`${all.filter((o) => !o.is_active).length} inactive`} />
        <AdminStat label="With a team member" value={all.filter((o) => o.members > 0).length} hint={`${all.filter((o) => o.members === 0).length} have nobody linked`} />
        <AdminStat label="Verified" value={all.filter((o) => o.verification_status === 'verified').length} />
        <AdminStat label="Open jobs" value={sum((o) => o.jobs_open)} hint={`${sum((o) => o.jobs)} posted in total`} />
        <AdminStat label="Applications" value={sum((o) => o.applications)} />
      </div>

      <AdminPanel flush title="All companies" description={`${rows.length} of ${all.length} shown.`}
        action={<div className="ad-toolbar"><ExportButton kind="organizations" /></div>}>
        <div className="px-[18px] pb-3">
          <Input value={q} placeholder="Search company, industry, city or contact"
            aria-label="Search companies" className="max-w-md"
            onChange={(e) => setParams((prev) => { const next = new URLSearchParams(prev); e.target.value ? next.set('q', e.target.value) : next.delete('q'); return next; }, { replace: true })} />
        </div>
        <AdminTable columns={orgColumns} rows={rows} keyOf={(o) => o.id}
          empty={<AdminEmpty title={all.length ? 'No company matches that search' : 'No companies yet'}>{all.length ? 'Try a shorter search.' : 'Companies appear here once an employer creates one.'}</AdminEmpty>} />
      </AdminPanel>

      <AdminPanel flush title="Jobs" description="Every job posted on LANSA."
        action={<div className="ad-toolbar"><ExportButton kind="jobs" label="Export jobs" /><ExportButton kind="applications" label="Export applications" /></div>}>
        {jobs.error ? <AdminEmpty title="Jobs could not be loaded">Please refresh the page.</AdminEmpty>
          : <AdminTable columns={jobColumns} rows={jobs.data ?? []} keyOf={(j) => j.id}
              empty={<AdminEmpty title={jobs.isLoading ? 'Loading jobs…' : 'No jobs posted yet'} />} />}
      </AdminPanel>
    </>
  );
}
