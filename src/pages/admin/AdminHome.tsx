import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Briefcase, Building2, ChevronRight, FileText, Handshake, UserPlus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAdminOverview } from '@/hooks/admin/useAdminData';
import { AdminBars, AdminColumns, AdminEmpty, AdminError, AdminLoading, AdminPanel, AdminStat, RefreshButton } from '@/components/admin/adminUi';
import { SEGMENTS, pct, segmentMatrix, timeAgo, userTypeLabel } from '@/lib/admin/adminModel';

const FEED_ICON: Record<string, typeof UserPlus> = {
  signup: UserPlus, certified: Award, organization: Building2, job: Briefcase, application: FileText, match: Handshake,
};
const FEED_NOTE: Record<string, string> = {
  signup: 'Signed up', certified: 'Certification', organization: 'New company', job: 'Job posted', application: 'Application', match: 'Match',
};
const weekLabel = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export default function AdminHome() {
  const { data: o, isLoading, error, refetch, isFetching } = useAdminOverview();
  const { toast } = useToast();
  const [scoring, setScoring] = useState(false);

  const recalculate = async () => {
    setScoring(true);
    try {
      const { error: fnError } = await supabase.functions.invoke('update-user-colors');
      if (fnError) throw fnError;
      await refetch();
      toast({ title: 'Segments recalculated', description: 'Every member was scored again from their latest activity.' });
    } catch {
      toast({ title: 'Segments were not recalculated', description: 'Please try again in a moment.', variant: 'destructive' });
    } finally {
      setScoring(false);
    }
  };

  if (isLoading) return <AdminLoading rows={3} />;
  if (error || !o) return <AdminError error={error} onRetry={() => refetch()} />;

  const a = o.accounts, m = o.marketplace, c = o.certification;
  const seg = segmentMatrix(o.segments);
  const attention = [
    { label: 'Email not confirmed', value: a.unconfirmed, to: '/admin/support' },
    { label: 'Signed up without a profile', value: a.without_profile, to: '/admin/support' },
    { label: 'Mentors waiting for review', value: o.content.mentors_pending, to: '/admin/mentors' },
    { label: 'Applications waiting for an answer', value: m.applications_pending, to: '/admin/organizations' },
    { label: 'Companies without a team member', value: m.organizations - m.organizations_with_members, to: '/admin/organizations' },
  ];

  return (
    <>
      <div className="ad-toolbar">
        <p className="ad-note ad-grow">Live numbers, counted {timeAgo(o.generated_at)}.</p>
        <RefreshButton onClick={() => refetch()} busy={isFetching && !scoring} />
        <RefreshButton onClick={recalculate} busy={scoring} label="Recalculate segments" />
      </div>

      <div className="ad-stats">
        <AdminStat label="Accounts" value={a.total} hint={`${a.with_profile} with a profile, ${a.without_profile} without`} to="/admin/users" />
        <AdminStat label="New this week" value={a.new_7d} hint={`${a.new_30d} in the last 30 days`} />
        <AdminStat label="Seen in the last 30 days" value={a.active_30d} hint={`${pct(a.active_30d, a.total)}% of all accounts`} to="/admin/analytics" />
        <AdminStat label="Certified members" value={c.certified} hint={`${c.exams_passed} exams passed in total`} />
        <AdminStat label="Companies" value={m.organizations} hint={`${m.organizations_with_members} have a team member`} to="/admin/organizations" />
        <AdminStat label="Open jobs" value={m.jobs_open} hint={`${m.applications} application${m.applications === 1 ? '' : 's'} so far`} />
      </div>

      <div className="ad-grid is-wide">
        <AdminPanel title="Sign-ups" description="New accounts per week, last 12 weeks.">
          <AdminColumns label="New accounts per week" points={o.signups_weekly.map((w) => ({ label: weekLabel(w.week), value: w.users }))} />
        </AdminPanel>
        <AdminPanel title="Who is on LANSA" description="Accounts by the type they chose.">
          <AdminBars showShare rows={(['job_seeker', 'employer', 'mentor', 'not_set'] as const).map((t) => ({ label: userTypeLabel(t), value: a[t], tone: t === 'not_set' ? 'mango' as const : undefined }))} />
        </AdminPanel>
      </div>

      <AdminPanel title="Engagement segments" description={`How the ${seg.total} members with a profile are scored right now.`}
        action={<Link to="/admin/trends" className="text-sm font-semibold text-primary inline-flex items-center gap-1">See trends <ChevronRight className="h-4 w-4" /></Link>}>
        <div className="ad-stats">
          {SEGMENTS.map((s) => (
            <AdminStat key={s.key} tone={s.tone} label={s.label} value={seg.totals[s.key]} hint={`${pct(seg.totals[s.key], seg.total)}% · ${s.meaning}`} />
          ))}
        </div>
      </AdminPanel>

      <div className="ad-grid is-2">
        <AdminPanel title="Hiring" description="Everything employers and candidates did, all time.">
          <AdminBars rows={[
            { label: 'Times an employer showed interest', value: m.interest_shown },
            { label: 'Times an employer passed', value: m.passes, tone: 'mango' },
            { label: 'Matches', value: m.matches, tone: 'lagoon' },
            { label: 'Job applications', value: m.applications, tone: 'blue' },
          ]} />
        </AdminPanel>
        <AdminPanel title="Certification" description="Exams are free right now.">
          <AdminBars of={Math.max(1, c.exams_started)} rows={[
            { label: 'Exams started', value: c.exams_started },
            { label: 'Exams finished', value: c.exams_finished, tone: 'blue' },
            { label: 'Exams passed', value: c.exams_passed, tone: 'lagoon', note: `${pct(c.exams_passed, c.exams_finished)}% of finished` },
          ]} />
        </AdminPanel>
      </div>

      <div className="ad-grid is-wide">
        <AdminPanel title="Latest activity" description="The most recent real events across LANSA.">
          {o.recent.length ? (
            <ul className="ad-feed">
              {o.recent.map((r, i) => {
                const Icon = FEED_ICON[r.kind] ?? UserPlus;
                return (
                  <li key={`${r.at}-${i}`}>
                    <span className="ad-feed-icon"><Icon aria-hidden="true" /></span>
                    <p>{r.label}<small>{FEED_NOTE[r.kind] ?? 'Activity'}</small></p>
                    <time dateTime={r.at}>{timeAgo(r.at)}</time>
                  </li>
                );
              })}
            </ul>
          ) : <AdminEmpty title="Nothing has happened yet">Sign-ups, certifications, jobs and matches show up here.</AdminEmpty>}
        </AdminPanel>
        <AdminPanel title="Needs attention" description="Things only an admin is likely to notice.">
          <ul className="ad-feed">
            {attention.map((item) => (
              <li key={item.label}>
                <p>{item.label}</p>
                <Link to={item.to} className="inline-flex items-center gap-1 font-bold tabular-nums text-primary" aria-label={`${item.label}: ${item.value}`}>
                  {item.value}<ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </AdminPanel>
      </div>
    </>
  );
}
