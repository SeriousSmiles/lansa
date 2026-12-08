import { formatStamp, segmentLabel, userTypeLabel } from './adminModel';

/** One CSV column: where the value comes from and how it is written. */
export interface ExportColumn { key: string; header: string; as?: 'date' | 'day' | 'yesno' | 'segment' | 'usertype' }

export type ExportKind =
  | 'users' | 'organizations' | 'jobs' | 'applications' | 'certifications' | 'payments'
  | 'events' | 'pass_emails' | 'segment_changes' | 'segment_snapshots';

export const EXPORTS: Record<ExportKind, { label: string; about: string; file: string; columns: ExportColumn[] }> = {
  users: { label: 'Members', about: 'Every account, with type, segment, certification and last seen.', file: 'lansa-members', columns: [
    { key: 'name', header: 'Name' }, { key: 'email', header: 'Email' }, { key: 'user_type', header: 'Account type', as: 'usertype' },
    { key: 'organization', header: 'Company' }, { key: 'title', header: 'Headline' }, { key: 'location', header: 'Location' },
    { key: 'segment', header: 'Segment', as: 'segment' }, { key: 'segment_override', header: 'Segment set by admin', as: 'yesno' },
    { key: 'intent', header: 'Intent' }, { key: 'has_profile', header: 'Has profile', as: 'yesno' },
    { key: 'onboarding_completed', header: 'Setup finished', as: 'yesno' }, { key: 'email_confirmed_at', header: 'Email confirmed', as: 'date' },
    { key: 'certified', header: 'Certified', as: 'yesno' }, { key: 'verified', header: 'Verified', as: 'yesno' },
    { key: 'certified_at', header: 'Certified on', as: 'day' }, { key: 'visible_to_employers', header: 'Appears to employers', as: 'yesno' },
    { key: 'created_at', header: 'Signed up', as: 'date' }, { key: 'last_sign_in_at', header: 'Last sign-in', as: 'date' },
    { key: 'last_active_at', header: 'Last tracked activity', as: 'date' }, { key: 'last_seen', header: 'Last seen', as: 'date' },
    { key: 'user_id', header: 'Member ID' },
  ] },
  organizations: { label: 'Organizations', about: 'Every company with team size, jobs and applications.', file: 'lansa-organizations', columns: [
    { key: 'name', header: 'Company' }, { key: 'industry', header: 'Industry' }, { key: 'size_range', header: 'Size' },
    { key: 'city', header: 'City' }, { key: 'country', header: 'Country' }, { key: 'website', header: 'Website' },
    { key: 'contact_email', header: 'Contact email' }, { key: 'members', header: 'Team members' }, { key: 'jobs_open', header: 'Open jobs' },
    { key: 'jobs', header: 'Jobs posted' }, { key: 'applications', header: 'Applications' }, { key: 'plan_type', header: 'Plan' },
    { key: 'verification_status', header: 'Verification' }, { key: 'is_active', header: 'Active', as: 'yesno' },
    { key: 'created_at', header: 'Created', as: 'date' }, { key: 'id', header: 'Company ID' },
  ] },
  jobs: { label: 'Jobs', about: 'Every job posted, open or closed.', file: 'lansa-jobs', columns: [
    { key: 'title', header: 'Job' }, { key: 'organization', header: 'Company' }, { key: 'category', header: 'Category' },
    { key: 'job_type', header: 'Type' }, { key: 'location', header: 'Location' }, { key: 'is_remote', header: 'Remote possible', as: 'yesno' },
    { key: 'salary_range', header: 'Compensation' }, { key: 'open', header: 'Open', as: 'yesno' }, { key: 'applications', header: 'Applications' },
    { key: 'posted_at', header: 'Posted', as: 'date' }, { key: 'expires_at', header: 'Closes', as: 'date' }, { key: 'id', header: 'Job ID' },
  ] },
  applications: { label: 'Applications', about: 'Every job application and its status.', file: 'lansa-applications', columns: [
    { key: 'job', header: 'Job' }, { key: 'organization', header: 'Company' }, { key: 'applicant', header: 'Applicant' },
    { key: 'applicant_email', header: 'Applicant email' }, { key: 'status', header: 'Status' },
    { key: 'created_at', header: 'Applied', as: 'date' }, { key: 'updated_at', header: 'Last change', as: 'date' },
  ] },
  certifications: { label: 'Certification exams', about: 'Every finished exam with score and result.', file: 'lansa-certification-exams', columns: [
    { key: 'name', header: 'Name' }, { key: 'email', header: 'Email' }, { key: 'sector', header: 'Exam' }, { key: 'total_score', header: 'Score' },
    { key: 'passed', header: 'Passed', as: 'yesno' }, { key: 'high_performer', header: 'High performer', as: 'yesno' },
    { key: 'verification_code', header: 'Certificate code' }, { key: 'created_at', header: 'Finished', as: 'date' },
  ] },
  payments: { label: 'Payments', about: 'Every payment with amount and status.', file: 'lansa-payments', columns: [
    { key: 'name', header: 'Name' }, { key: 'email', header: 'Email' }, { key: 'payment_type', header: 'For' }, { key: 'amount', header: 'Amount' },
    { key: 'currency', header: 'Currency' }, { key: 'status', header: 'Status' }, { key: 'provider', header: 'Paid through' },
    { key: 'created_at', header: 'Started', as: 'date' }, { key: 'completed_at', header: 'Completed', as: 'date' },
  ] },
  events: { label: 'Events', about: 'Every event with registrations and check-ins.', file: 'lansa-events', columns: [
    { key: 'title', header: 'Event' }, { key: 'organization', header: 'Host' }, { key: 'event_date', header: 'Date' }, { key: 'venue', header: 'Venue' },
    { key: 'is_published', header: 'Published', as: 'yesno' }, { key: 'registration_open', header: 'Registration open', as: 'yesno' },
    { key: 'registrations', header: 'Registrations' }, { key: 'checked_in', header: 'Checked in' }, { key: 'pass_emails_failed', header: 'Pass emails failed' },
    { key: 'slug', header: 'Link name' }, { key: 'created_at', header: 'Created', as: 'date' },
  ] },
  pass_emails: { label: 'Event pass emails not delivered', about: 'Guests whose pass email has not been sent yet or failed.', file: 'lansa-pass-emails', columns: [
    { key: 'event', header: 'Event' }, { key: 'guest', header: 'Guest' }, { key: 'email', header: 'Email' }, { key: 'email_status', header: 'Status' },
    { key: 'email_attempts', header: 'Attempts' }, { key: 'email_last_error', header: 'Last problem' }, { key: 'created_at', header: 'Registered', as: 'date' },
  ] },
  segment_changes: { label: 'Segment changes', about: 'Each time a member moved segment and was emailed.', file: 'lansa-segment-changes', columns: [
    { key: 'name', header: 'Name' }, { key: 'email', header: 'Email' }, { key: 'old_segment', header: 'From', as: 'segment' },
    { key: 'new_segment', header: 'To', as: 'segment' }, { key: 'email_sent_at', header: 'When', as: 'date' },
  ] },
  segment_snapshots: { label: 'Daily segment counts', about: 'Members per segment and account type, one row per day.', file: 'lansa-daily-segments', columns: [
    { key: 'snapshot_date', header: 'Date' }, { key: 'user_type', header: 'Account type', as: 'usertype' },
    { key: 'segment', header: 'Segment', as: 'segment' }, { key: 'users', header: 'Members' },
  ] },
};

function cell(value: unknown, as?: ExportColumn['as']): string {
  if (as === 'yesno') return value ? 'Yes' : 'No';
  if (value === null || value === undefined) return as === 'segment' ? segmentLabel(null) : '';
  if (as === 'date') return formatStamp(String(value));
  if (as === 'day') return formatStamp(String(value), false);
  if (as === 'segment') return segmentLabel(String(value));
  if (as === 'usertype') return userTypeLabel(String(value));
  if (Array.isArray(value)) return value.join('; ');
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

/** Quote for CSV, and stop spreadsheets from running member-typed text as a formula. */
function escape(text: string): string {
  const safe = /^[=+\-@\t\r]/.test(text) && !/^-?\d+(\.\d+)?$/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(rows: Record<string, unknown>[], columns: ExportColumn[]): string {
  const lines = [columns.map((c) => escape(c.header)).join(',')];
  for (const row of rows) lines.push(columns.map((c) => escape(cell(row[c.key], c.as))).join(','));
  return lines.join('\r\n');
}

export function exportFileName(base: string, now: Date = new Date()): string {
  return `${base}-${formatStamp(now.toISOString(), false)}.csv`;
}

/** Start the download in the browser. The leading mark makes Excel read accents correctly. */
export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
