/** Pure rules for the admin area: navigation, labels, number maths and member health checks. */

export type AdminIcon =
  | 'home' | 'analytics' | 'trends' | 'history' | 'members' | 'companies' | 'mentors'
  | 'updates' | 'videos' | 'payments' | 'support' | 'handbook' | 'settings';

export interface AdminNavItem { path: string; title: string; description: string; icon: AdminIcon }

export const ADMIN_NAV: { label: string; items: AdminNavItem[] }[] = [
  { label: 'Overview', items: [
    { path: '/admin', title: 'Home', description: 'Where LANSA stands today, from live numbers.', icon: 'home' },
    { path: '/admin/analytics', title: 'Analytics', description: 'Who is here, how recently, and how hiring and certification move.', icon: 'analytics' },
    { path: '/admin/trends', title: 'Trends', description: 'Engagement segments and the emails sent when members change segment.', icon: 'trends' },
    { path: '/admin/historical', title: 'History', description: 'Daily segment counts and every recorded segment change.', icon: 'history' },
  ] },
  { label: 'People', items: [
    { path: '/admin/users', title: 'Members', description: 'Everyone with a profile, their segment and their status.', icon: 'members' },
    { path: '/admin/organizations', title: 'Organizations', description: 'Companies, their team, jobs and applications.', icon: 'companies' },
    { path: '/admin/mentors', title: 'Mentors', description: 'Review mentors before they can publish.', icon: 'mentors' },
  ] },
  { label: 'Publishing', items: [
    { path: '/admin/updates', title: 'Product updates', description: 'Announcements shown to members.', icon: 'updates' },
    { path: '/admin/content', title: 'Videos', description: 'Videos in the Resources library.', icon: 'videos' },
  ] },
  { label: 'Money', items: [
    { path: '/admin/pricing', title: 'Payments', description: 'Completed payments and the certification pricing wall.', icon: 'payments' },
  ] },
  { label: 'Help', items: [
    { path: '/admin/support', title: 'Support', description: 'Look up a member and see which accounts need attention.', icon: 'support' },
    { path: '/admin/documents', title: 'Handbook', description: 'What every number means and the rules LANSA runs on.', icon: 'handbook' },
    { path: '/admin/settings', title: 'Settings', description: 'Admins, the action log and all exports.', icon: 'settings' },
  ] },
];

export const ADMIN_PAGES: AdminNavItem[] = ADMIN_NAV.flatMap((g) => g.items);

export function adminPageFor(pathname: string): AdminNavItem {
  const clean = pathname.replace(/\/+$/, '') || '/admin';
  return ADMIN_PAGES.find((p) => p.path === clean)
    ?? [...ADMIN_PAGES].sort((a, b) => b.path.length - a.path.length).find((p) => p.path !== '/admin' && clean.startsWith(p.path + '/'))
    ?? ADMIN_PAGES[0];
}

/** Where "Back to app" leads: the admin's own home in the app. */
export function backToAppPath(userType?: string | null): string {
  if (userType === 'employer') return '/employer-dashboard';
  if (userType === 'mentor') return '/mentor-dashboard';
  return '/dashboard';
}

export type SegmentKey = 'purple' | 'green' | 'orange' | 'red';
export const SEGMENTS: { key: SegmentKey; label: string; tone: 'lagoon' | 'blue' | 'mango' | 'coral'; meaning: string }[] = [
  { key: 'purple', label: 'Advocate', tone: 'lagoon', meaning: 'Uses LANSA for its core purpose, creates things and keeps coming back.' },
  { key: 'green', label: 'Engaged', tone: 'blue', meaning: 'Active and getting value from several features.' },
  { key: 'orange', label: 'Underused', tone: 'mango', meaning: 'Uses one or two features, not the full potential.' },
  { key: 'red', label: 'Drifting', tone: 'coral', meaning: 'No meaningful activity for 21 days or more.' },
];
export const segmentLabel = (key?: string | null) => SEGMENTS.find((s) => s.key === key)?.label ?? 'Not scored';

export const USER_TYPES = ['job_seeker', 'employer', 'mentor', 'not_set'] as const;
export const USER_TYPE_LABEL: Record<string, string> = {
  job_seeker: 'Job seeker', employer: 'Employer', mentor: 'Mentor', not_set: 'Not chosen yet',
};
export const userTypeLabel = (t?: string | null) => USER_TYPE_LABEL[t || 'not_set'] ?? 'Not chosen yet';

/** Whole-number percentage; 0 when there is nothing to divide by. */
export function pct(part: number, total: number): number {
  if (!total || total <= 0 || !Number.isFinite(part)) return 0;
  return Math.round((part / total) * 100);
}

export function formatMoney(cents: number, currency = 'XCG'): string {
  const amount = (Number(cents) || 0) / 100;
  return `${currency} ${amount.toLocaleString('en-US', { minimumFractionDigits: amount % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
}

const CURACAO = 'America/Curacao';
/** "2026-12-08 13:45" in Curaçao time; empty for missing or invalid dates. */
export function formatStamp(value?: string | null, withTime = true): string {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: CURACAO, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const date = `${get('year')}-${get('month')}-${get('day')}`;
  return withTime ? `${date} ${get('hour') === '24' ? '00' : get('hour')}:${get('minute')}` : date;
}

export function formatDay(value?: string | null): string {
  if (!value) return 'Never';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Never';
  return d.toLocaleDateString('en-GB', { timeZone: CURACAO, day: 'numeric', month: 'short', year: 'numeric' });
}

export function timeAgo(value?: string | null, now: Date = new Date()): string {
  if (!value) return 'never';
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return 'never';
  const mins = Math.max(0, Math.round((now.getTime() - then) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 60) return `${days} day${days === 1 ? '' : 's'} ago`;
  return `${Math.round(days / 30)} months ago`;
}

export interface AdminMember {
  user_id: string; name: string | null; email: string | null; user_type: string;
  has_profile: boolean; onboarding_completed: boolean; segment: string | null; segment_override: boolean;
  intent: string | null; title: string | null; location: string | null; visible_to_employers: boolean;
  certified: boolean; verified: boolean; certified_at: string | null; organization: string | null;
  created_at: string; email_confirmed_at: string | null; last_sign_in_at: string | null;
  last_active_at: string | null; last_seen: string | null;
}

export interface HealthCheck { label: string; ok: boolean; detail: string }

/** Plain-language account checks used on the Support page. */
export function memberHealth(m: AdminMember, now: Date = new Date()): HealthCheck[] {
  const seeker = m.user_type === 'job_seeker';
  const checks: HealthCheck[] = [
    { label: 'Email confirmed', ok: !!m.email_confirmed_at, detail: m.email_confirmed_at ? `Confirmed ${formatDay(m.email_confirmed_at)}` : 'Has not clicked the confirmation link, so cannot sign in yet.' },
    { label: 'Profile created', ok: m.has_profile, detail: m.has_profile ? 'Has a profile.' : 'Signed up but never reached the profile step.' },
    { label: 'Account type chosen', ok: m.user_type !== 'not_set', detail: m.user_type !== 'not_set' ? userTypeLabel(m.user_type) : 'Has not chosen job seeker, employer or mentor.' },
    { label: 'Setup finished', ok: m.onboarding_completed, detail: m.onboarding_completed ? 'Finished the setup steps.' : 'Still inside the setup steps.' },
    { label: 'Has signed in', ok: !!m.last_seen, detail: m.last_seen ? `Last seen ${timeAgo(m.last_seen, now)}` : 'Never signed in.' },
  ];
  if (seeker) {
    checks.push({ label: 'Certified', ok: m.certified, detail: m.certified ? `Passed${m.certified_at ? ` on ${formatDay(m.certified_at)}` : ''}.` : 'Has not passed a certification exam.' });
    checks.push({
      label: 'Shown to employers', ok: m.visible_to_employers && m.verified,
      detail: m.visible_to_employers && m.verified ? 'Appears in employer discovery.'
        : !m.verified ? 'Employers only see certified and verified members.'
        : 'Certified, but has "Appear to employers" switched off.',
    });
  } else if (m.user_type === 'employer') {
    checks.push({ label: 'Linked to a company', ok: !!m.organization, detail: m.organization ? m.organization : 'Not an active member of any company.' });
  }
  return checks;
}

const DAY = 86_400_000;
/** Accounts that need someone to look at them. */
export function attentionLists(members: AdminMember[], now: Date = new Date()) {
  const older = (v: string, days: number) => now.getTime() - new Date(v).getTime() > days * DAY;
  return {
    unconfirmed: members.filter((m) => !m.email_confirmed_at),
    noProfile: members.filter((m) => !!m.email_confirmed_at && !m.has_profile),
    stalled: members.filter((m) => m.has_profile && !m.onboarding_completed && older(m.created_at, 7)),
    hiddenCertified: members.filter((m) => m.certified && m.verified && !m.visible_to_employers),
  };
}

export function searchMembers(members: AdminMember[], query: string, limit = 8): AdminMember[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  return members.filter((m) => (m.name || '').toLowerCase().includes(q) || (m.email || '').toLowerCase().includes(q)).slice(0, limit);
}

export interface SegmentCell { segment: string; user_type: string; users: number }
/** Segment counts as one row per account type, with totals. */
export function segmentMatrix(cells: SegmentCell[]) {
  const rows = USER_TYPES.map((type) => {
    const counts = Object.fromEntries(SEGMENTS.map((s) => [s.key, 0])) as Record<SegmentKey, number>;
    cells.filter((c) => c.user_type === type).forEach((c) => { if (c.segment in counts) counts[c.segment as SegmentKey] += Number(c.users) || 0; });
    return { type, counts, total: SEGMENTS.reduce((n, s) => n + counts[s.key], 0) };
  }).filter((r) => r.total > 0);
  const totals = Object.fromEntries(SEGMENTS.map((s) => [s.key, rows.reduce((n, r) => n + r.counts[s.key], 0)])) as Record<SegmentKey, number>;
  return { rows, totals, total: SEGMENTS.reduce((n, s) => n + totals[s.key], 0) };
}

export interface SegmentChange { old_segment: string | null; new_segment: string; email_sent_at: string }
/** Segment changes per week (Monday start), newest first. */
export function weeklySegmentChanges(changes: SegmentChange[]) {
  const weeks = new Map<string, { week: string; changes: number; to_drifting: number; recovered: number; improved: number }>();
  const rank: Record<string, number> = { red: 0, orange: 1, green: 2, purple: 3 };
  for (const c of changes) {
    const d = new Date(c.email_sent_at);
    if (Number.isNaN(d.getTime())) continue;
    const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - ((d.getUTCDay() + 6) % 7)));
    const week = monday.toISOString().slice(0, 10);
    const row = weeks.get(week) ?? { week, changes: 0, to_drifting: 0, recovered: 0, improved: 0 };
    row.changes += 1;
    if (c.new_segment === 'red') row.to_drifting += 1;
    if (c.old_segment === 'red' && c.new_segment !== 'red') row.recovered += 1;
    if (c.old_segment && rank[c.new_segment] > rank[c.old_segment]) row.improved += 1;
    weeks.set(week, row);
  }
  return [...weeks.values()].sort((a, b) => b.week.localeCompare(a.week));
}
