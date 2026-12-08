import { useAdminOverview } from '@/hooks/admin/useAdminData';
import { AdminBars, AdminError, AdminLoading, AdminPanel, AdminStat, ExportButton, SegmentPill } from '@/components/admin/adminUi';
import { SEGMENTS, pct, segmentMatrix, userTypeLabel } from '@/lib/admin/adminModel';

const SECTOR: Record<string, string> = { office: 'Office', service: 'Service', technical: 'Technical', digital: 'Digital' };

export default function AdminAnalytics() {
  const { data: o, isLoading, error, refetch } = useAdminOverview();
  if (isLoading) return <AdminLoading rows={3} />;
  if (error || !o) return <AdminError error={error} onRetry={() => refetch()} />;

  const a = o.accounts, r = o.recency, c = o.certification, m = o.marketplace;
  const seg = segmentMatrix(o.segments);

  return (
    <>
      <div className="ad-toolbar">
        <p className="ad-note ad-grow">All figures are counted from live data each time this page opens.</p>
        <ExportButton kind="users" label="Export members" />
        <ExportButton kind="certifications" label="Export exams" />
      </div>

      <AdminPanel flush title="Segments by account type" description="Members with a profile, by who they are and how engaged they are.">
        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead><tr><th>Account type</th>{SEGMENTS.map((s) => <th key={s.key} className="is-num"><SegmentPill segment={s.key} /></th>)}<th className="is-num">Total</th></tr></thead>
            <tbody>
              {seg.rows.map((row) => (
                <tr key={row.type}>
                  <td><strong>{userTypeLabel(row.type)}</strong></td>
                  {SEGMENTS.map((s) => <td key={s.key} className="is-num">{row.counts[s.key]}<small>{pct(row.counts[s.key], row.total)}%</small></td>)}
                  <td className="is-num"><strong>{row.total}</strong></td>
                </tr>
              ))}
              <tr>
                <td><strong>Everyone</strong></td>
                {SEGMENTS.map((s) => <td key={s.key} className="is-num"><strong>{seg.totals[s.key]}</strong><small>{pct(seg.totals[s.key], seg.total)}%</small></td>)}
                <td className="is-num"><strong>{seg.total}</strong></td>
              </tr>
            </tbody>
          </table>
        </div>
      </AdminPanel>

      <div className="ad-grid is-2">
        <AdminPanel title="When people were last here" description="Latest of their last sign-in and last tracked activity.">
          <AdminBars showShare rows={[
            { label: 'Last 7 days', value: r.d0_7, tone: 'lagoon' },
            { label: '8 to 14 days ago', value: r.d8_14, tone: 'blue' },
            { label: '15 to 30 days ago', value: r.d15_30, tone: 'blue' },
            { label: '31 to 90 days ago', value: r.d31_90, tone: 'mango' },
            { label: 'More than 90 days ago', value: r.d90_plus, tone: 'coral' },
            { label: 'Never signed in', value: r.never, tone: 'coral' },
          ]} />
        </AdminPanel>
        <AdminPanel title="From sign-up to ready" description="How far accounts get through setup.">
          <AdminBars of={Math.max(1, a.total)} rows={[
            { label: 'Signed up', value: a.total },
            { label: 'Confirmed their email', value: a.total - a.unconfirmed, note: `${pct(a.total - a.unconfirmed, a.total)}%` },
            { label: 'Created a profile', value: a.with_profile, note: `${pct(a.with_profile, a.total)}%` },
            { label: 'Finished setup', value: a.onboarded, note: `${pct(a.onboarded, a.total)}%` },
            { label: 'Switched on "Appear to employers"', value: a.visible, note: `${pct(a.visible, a.total)}%`, tone: 'lagoon' },
          ]} />
        </AdminPanel>
      </div>

      <AdminPanel title="Certification" description="Exams are free right now, so there is no payment step.">
        <div className="ad-stats">
          <AdminStat label="People who started an exam" value={c.people_attempted} />
          <AdminStat label="Exams started" value={c.exams_started} hint={`${c.exams_finished} finished (${pct(c.exams_finished, c.exams_started)}%)`} />
          <AdminStat label="Pass rate" value={`${pct(c.exams_passed, c.exams_finished)}%`} hint={`${c.exams_passed} of ${c.exams_finished} finished exams`} tone="lagoon" />
          <AdminStat label="Certified members" value={c.certified} hint={`${c.verified} verified for employers`} />
          <AdminStat label="Sign-up to certified" value={c.avg_days_to_certify === null ? '–' : `${c.avg_days_to_certify} days`} hint="Average for certified members" />
        </div>
        {c.by_sector.length ? (
          <div className="mt-5">
            <AdminBars rows={c.by_sector.map((s) => ({ label: `${SECTOR[s.sector] ?? s.sector} exam`, value: s.finished, note: `${s.passed} passed` }))} />
          </div>
        ) : null}
      </AdminPanel>

      <div className="ad-grid is-2">
        <AdminPanel title="Hiring" description="All time.">
          <AdminBars rows={[
            { label: 'Open jobs', value: m.jobs_open, note: `${m.jobs} posted` },
            { label: 'Job applications', value: m.applications, note: `${m.applications_pending} waiting`, tone: 'blue' },
            { label: 'Employer showed interest', value: m.interest_shown },
            { label: 'Employer passed', value: m.passes, tone: 'mango' },
            { label: 'Matches', value: m.matches, note: `${pct(m.matches, m.interest_shown)}% of interest`, tone: 'lagoon' },
          ]} />
        </AdminPanel>
        <AdminPanel title="Other activity" description="Features outside hiring.">
          <div className="ad-stats">
            <AdminStat label="Coach replies, 7 days" value={o.coach.replies_7d} hint={`${o.coach.members_7d} member${o.coach.members_7d === 1 ? '' : 's'} used it`} />
            <AdminStat label="Resume exports" value={o.content.resume_exports} />
            <AdminStat label="Event registrations" value={o.events.registrations} hint={`${o.events.checked_in} checked in, ${o.events.events} events`} />
            <AdminStat label="Feed posts" value={o.content.posts} />
          </div>
        </AdminPanel>
      </div>
    </>
  );
}
