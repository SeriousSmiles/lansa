import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CircleAlert, CircleCheck, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAdminDataset, useAdminExport, useAdminMembers, useAdminOverview } from '@/hooks/admin/useAdminData';
import { AdminEmpty, AdminError, AdminLoading, AdminPanel, AdminTable, SegmentPill, type AdminColumn } from '@/components/admin/adminUi';
import { EXPORTS } from '@/lib/admin/adminExport';
import { attentionLists, formatDay, memberHealth, searchMembers, timeAgo, userTypeLabel, type AdminMember } from '@/lib/admin/adminModel';

interface PassEmail { id: string; event: string; guest: string; email: string | null; email_status: string | null; email_attempts: number; email_last_error: string | null; created_at: string }

const memberColumns: AdminColumn<AdminMember>[] = [
  { header: 'Member', cell: (m) => <><strong>{m.name || 'No name yet'}</strong><small>{m.email}</small></> },
  { header: 'Type', cell: (m) => userTypeLabel(m.user_type) },
  { header: 'Signed up', cell: (m) => formatDay(m.created_at) },
  { header: 'Last seen', cell: (m) => (m.last_seen ? timeAgo(m.last_seen) : 'Never') },
];
const passColumns: AdminColumn<PassEmail>[] = [
  { header: 'Guest', cell: (p) => <><strong>{p.guest || 'Guest'}</strong><small>{p.email}</small></> },
  { header: 'Event', cell: (p) => p.event },
  { header: 'Status', cell: (p) => p.email_status ?? 'Not sent' },
  { header: 'Attempts', num: true, cell: (p) => p.email_attempts },
  { header: 'Last problem', cell: (p) => p.email_last_error ?? '–' },
];

function Queue({ title, why, members, file }: { title: string; why: string; members: AdminMember[]; file: string }) {
  const { exportRows, busy } = useAdminExport();
  return (
    <details className="ad-panel ad-queue">
      <summary className="ad-panel-head">
        <div><h2>{title}</h2><p>{why}</p></div>
        <span className="ad-queue-count">{members.length}</span>
      </summary>
      {members.length ? (
        <>
          <div className="px-[18px] pb-3">
            <Button variant="pill-white" size="sm" disabled={busy === file}
              onClick={() => exportRows(title, file, members as unknown as Record<string, unknown>[], EXPORTS.users.columns)}>
              <Download className="h-4 w-4" />Export this list
            </Button>
          </div>
          <AdminTable columns={memberColumns} rows={members} keyOf={(m) => m.user_id} empty={null} />
        </>
      ) : <AdminEmpty title="Nobody right now" />}
    </details>
  );
}

export default function AdminSupport() {
  const members = useAdminMembers();
  const passes = useAdminDataset<PassEmail>('pass_emails');
  const overview = useAdminOverview();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const [pickedId, setPickedId] = useState<string | null>(null);

  const all = members.data ?? [];
  const results = useMemo(() => searchMembers(all, q), [all, q]);
  const lists = useMemo(() => attentionLists(all), [all]);
  const picked = all.find((m) => m.user_id === pickedId) ?? (results.length === 1 ? results[0] : null);

  if (members.isLoading) return <AdminLoading />;
  if (members.error) return <AdminError error={members.error} onRetry={() => members.refetch()} />;

  return (
    <>
      <AdminPanel title="Find a member" description="Type a name or email to see why someone may be stuck.">
        <Input value={q} placeholder="Name or email" aria-label="Find a member" className="max-w-md"
          onChange={(e) => { setPickedId(null); setParams((prev) => { const next = new URLSearchParams(prev); e.target.value ? next.set('q', e.target.value) : next.delete('q'); return next; }, { replace: true }); }} />

        {q.trim().length >= 2 && !results.length ? <AdminEmpty title="No account matches">Check the spelling, or try part of the email address.</AdminEmpty> : null}

        {results.length > 1 && !pickedId ? (
          <ul className="ad-feed mt-3">
            {results.map((m) => (
              <li key={m.user_id}>
                <p>{m.name || 'No name yet'}<small>{m.email} · {userTypeLabel(m.user_type)}</small></p>
                <Button variant="pill-white" size="sm" onClick={() => setPickedId(m.user_id)}>Check account</Button>
              </li>
            ))}
          </ul>
        ) : null}

        {picked ? (
          <div className="mt-5 flex flex-col gap-4">
            <div className="ad-toolbar">
              <div className="ad-grow">
                <p className="font-urbanist text-xl font-extrabold">{picked.name || 'No name yet'}</p>
                <p className="ad-note">{picked.email} · {userTypeLabel(picked.user_type)} · signed up {formatDay(picked.created_at)}</p>
              </div>
              {picked.has_profile ? <SegmentPill segment={picked.segment} /> : null}
              {picked.has_profile ? <Link to={`/admin/users?search=${encodeURIComponent(picked.email ?? '')}`} className="text-sm font-semibold text-primary">Open in Members</Link> : null}
            </div>
            <div className="ad-checks">
              {memberHealth(picked).map((c) => (
                <div key={c.label} className={`ad-check${c.ok ? '' : ' is-off'}`}>
                  {c.ok ? <CircleCheck aria-hidden="true" /> : <CircleAlert aria-hidden="true" />}
                  <span><strong>{c.label}</strong><small>{c.detail}</small></span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </AdminPanel>

      <div>
        <h2 className="font-urbanist text-lg font-extrabold">Needs attention</h2>
        <p className="ad-note">Open a list to see who is on it.</p>
      </div>
      <Queue title="Email not confirmed" why="Signed up but never clicked the confirmation link, so they cannot sign in." members={lists.unconfirmed} file="lansa-email-not-confirmed" />
      <Queue title="Confirmed, but no profile" why="Their email works, but they never reached the profile step." members={lists.noProfile} file="lansa-no-profile" />
      <Queue title="Setup not finished after a week" why="Has a profile but is still inside the setup steps." members={lists.stalled} file="lansa-setup-not-finished" />
      <Queue title="Certified but hidden from employers" why={'Passed and verified, but "Appear to employers" is off.'} members={lists.hiddenCertified} file="lansa-certified-hidden" />

      <AdminPanel flush title="Event pass emails not delivered" description="Guests whose pass email is still waiting or failed.">
        <AdminTable columns={passColumns} rows={passes.data ?? []} keyOf={(p) => p.id}
          empty={<AdminEmpty title={passes.isLoading ? 'Checking…' : 'Every pass email was delivered'} />} />
      </AdminPanel>

      {overview.data?.content.mentors_pending ? (
        <AdminPanel title="Mentors waiting for review" description="They cannot publish until you decide.">
          <Link to="/admin/mentors" className="text-sm font-semibold text-primary">Review {overview.data.content.mentors_pending} mentor{overview.data.content.mentors_pending === 1 ? '' : 's'}</Link>
        </AdminPanel>
      ) : null}
    </>
  );
}
