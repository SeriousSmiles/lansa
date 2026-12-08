import { AdminPanel, SegmentPill } from '@/components/admin/adminUi';
import { SEGMENTS } from '@/lib/admin/adminModel';

const NUMBERS: [string, string][] = [
  ['Accounts', 'Everyone who signed up, including people who never confirmed their email or created a profile.'],
  ['Members', 'Accounts that have a profile. The Members page lists these.'],
  ['Last seen', 'The later of someone’s last sign-in and their last tracked activity (an action in the app or a chat message).'],
  ['Seen in the last 30 days', 'Accounts whose "last seen" falls in the last 30 days.'],
  ['Certified', 'Members with an account who passed a LANSA certification exam. Passed exams of deleted accounts still count as exams, not as certified members.'],
  ['Verified', 'Certified members whose certification is confirmed. Only these can be shown to employers.'],
  ['Team member', 'A person actively linked to a company. A company without one was created but nobody can manage it.'],
  ['Open job', 'A job that is switched on and has not passed its closing date.'],
  ['Interest shown', 'Each time an employer chose "interested" or sent a nudge on a candidate.'],
  ['Match', 'An employer and a candidate who both said yes. A match opens a chat.'],
  ['Collected', 'Completed payments only. Payments that were started and abandoned are listed as not completed.'],
];

const RULES: { title: string; lines: string[] }[] = [
  { title: 'Who employers can see', lines: [
    'Only signed-in employers can browse candidates.',
    'A member appears only when they passed certification, are verified, and switched on "Appear to employers".',
    'Employers never see example or placeholder candidates.',
  ] },
  { title: 'Certification', lines: [
    'There are four exams: Office, Service, Technical and Digital.',
    'Exams are free right now. The normal fee of XCG 25 is paused until you bring it back.',
    'Each passed exam gives the member one seal and a certificate with a code anyone can check.',
  ] },
  { title: 'LANSA AI coach', lines: [
    'The coach only answers when a member starts the conversation; it never runs on its own.',
    'Each member gets 15 replies a day, counted in Curaçao time. A reply that fails is not counted.',
    'The coach talks to a member only about their own profile and never reveals other members’ data.',
    'Coach conversations are private. Admins see how many replies were used, never what was said.',
    'Only short fixed labels about how someone approaches work can shape how they are presented to employers, and only for members who chose to appear to employers.',
  ] },
  { title: 'Emails members receive', lines: [
    'A member gets an email when they move to a different engagement segment.',
    'Nobody gets more than one of these emails in five days.',
    'Advocates are never sent the "we miss you" email.',
  ] },
  { title: 'Exports and privacy', lines: [
    'Exports contain names and email addresses. Store them safely and delete them when you are done.',
    'Every export is written to the admin action log in Settings, with who exported what and when.',
    'All dates in exports are in Curaçao time.',
  ] },
];

export default function AdminDocuments() {
  return (
    <>
      <AdminPanel title="What the numbers mean" description="The same definitions are used on every admin page and in every export.">
        <div className="ad-doc"><dl>{NUMBERS.map(([term, text]) => <div key={term}><dt>{term}</dt><dd>{text}</dd></div>)}</dl></div>
      </AdminPanel>

      <AdminPanel title="Engagement segments" description="Every member with a profile is scored from what they do in the app.">
        <div className="ad-doc">
          <dl>{SEGMENTS.map((s) => <div key={s.key}><dt><SegmentPill segment={s.key} /></dt><dd>{s.meaning}</dd></div>)}</dl>
          <dl>
            <div><dt>How the score works</dt><dd>Valuable actions such as applying to a job, exporting a resume or sharing a profile add 25 points each. When someone has no tracked activity for more than 21 days, their score is halved.</dd></div>
            <div><dt>Setting a segment by hand</dt><dd>On the Members page you can set someone’s segment yourself. It stays as you set it until you clear it, and automatic scoring does not change it.</dd></div>
            <div><dt>Recalculate segments</dt><dd>The button on Home scores every member again from their latest activity.</dd></div>
          </dl>
        </div>
      </AdminPanel>

      <div className="ad-grid is-2">
        {RULES.map((r) => (
          <AdminPanel key={r.title} title={r.title}>
            <ul className="ad-doc list-disc pl-5 text-muted-foreground">{r.lines.map((l) => <li key={l}>{l}</li>)}</ul>
          </AdminPanel>
        ))}
      </div>
    </>
  );
}
