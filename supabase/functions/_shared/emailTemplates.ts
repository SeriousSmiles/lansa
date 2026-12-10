// Every notification and team email. All of them render through emailLayout so the design lives once.
import { callout, C, esc, facts, link, p, personCard, quote, renderEmail, SITE, small, strong, type CardPerson } from './emailLayout.ts';

export type Email = { subject: string; html: string };

const SETTINGS_NOTE = 'You are receiving this because of activity on your Lansa account.';
const hi = (name?: string | null) => p(`Hi ${esc((name || '').trim() || 'there')},`);
const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
/** Subjects are plain text: no line breaks and a sane length. */
const subj = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 140);

// ─── Team and company ─────────────────────────────────────────────────────────

export interface InvitationEmailData { organizationName: string; inviterName: string; recipientEmail: string; role: string; inviteUrl: string }
export function generateInvitationEmail(d: InvitationEmailData): Email {
  return {
    subject: subj(`${d.inviterName} invited you to join ${d.organizationName} on Lansa`),
    html: renderEmail({
      preheader: `Join ${d.organizationName} and hire together on Lansa.`,
      banner: 'team', eyebrow: 'Team invitation', title: `Join ${d.organizationName} on Lansa`,
      body: p('Hi there,') + p(`${strong(d.inviterName)} invited you to join ${strong(d.organizationName)} on Lansa, where the team posts jobs, reviews candidates and hires together.`) +
        facts([['Company', d.organizationName], ['Your role', cap(d.role)], ['Invited by', d.inviterName]]) + small('This invitation is valid for 7 days.'),
      cta: { label: 'Accept invitation', url: link(d.inviteUrl) },
      footer: 'If you did not expect this invitation, you can ignore this email.',
    }),
  };
}

export interface RequestEmailData { organizationName: string; requesterName: string; requesterEmail: string; adminName: string }
export function generateRequestNotificationEmail(d: RequestEmailData): Email {
  return {
    subject: subj(`${d.requesterName} asked to join ${d.organizationName}`),
    html: renderEmail({
      preheader: `Review the request to join ${d.organizationName}.`,
      banner: 'team', eyebrow: 'Join request', title: `${d.requesterName} wants to join your team`,
      body: hi(d.adminName) + p(`Someone asked to join ${strong(d.organizationName)} on Lansa. You decide whether they get access.`) +
        facts([['Name', d.requesterName], ['Email', d.requesterEmail], ['Company', d.organizationName]]),
      cta: { label: 'Review request', url: `${SITE}/organization/settings?section=requests` },
      footer: `You are receiving this because you manage ${d.organizationName} on Lansa.`,
    }),
  };
}

export interface ApprovalEmailData { organizationName: string; recipientName: string; role: string; dashboardUrl: string }
export function generateApprovalEmail(d: ApprovalEmailData): Email {
  return {
    subject: subj(`You are now part of ${d.organizationName} on Lansa`),
    html: renderEmail({
      preheader: `Your request to join ${d.organizationName} was approved.`,
      banner: 'team', eyebrow: 'Request approved', title: `Welcome to ${d.organizationName}`,
      body: hi(d.recipientName) + p(`Your request to join ${strong(d.organizationName)} was approved. You can now post jobs, review candidates and hire with your team.`) +
        facts([['Company', d.organizationName], ['Your role', cap(d.role)]]),
      cta: { label: 'Open your workspace', url: link(d.dashboardUrl, '/employer-dashboard') },
      footer: SETTINGS_NOTE,
    }),
  };
}

export function generateRejectionEmail(organizationName: string, recipientName: string): Email {
  return {
    subject: subj(`About your request to join ${organizationName}`),
    html: renderEmail({
      preheader: `An update on your request to join ${organizationName}.`,
      banner: null, eyebrow: 'Join request', title: 'Your request was not approved',
      body: hi(recipientName) + p(`Thank you for asking to join ${strong(organizationName)} on Lansa. The company did not approve the request this time.`) +
        p('If you think this is a mistake, contact the company directly. You can still create or join another company on Lansa.'),
      cta: { label: 'Open Lansa', url: SITE },
      footer: SETTINGS_NOTE,
    }),
  };
}

// ─── Connections and chat ─────────────────────────────────────────────────────

export interface ChatRequestEmailData { recipientName: string; requester?: CardPerson | null; introNote?: string | null; actionUrl: string }
export function generateChatRequestEmail(d: ChatRequestEmailData): Email {
  const who = d.requester?.name || 'Someone on Lansa';
  return {
    subject: subj(`${who} wants to connect with you on Lansa`),
    html: renderEmail({
      preheader: 'Review the request and decide whether to connect.',
      banner: 'message', eyebrow: 'Connection request', title: `${who} wants to connect`,
      body: hi(d.recipientName) + p(`${strong(who)} sent you a connection request. If you accept, a private chat opens between you.`) +
        (d.requester ? personCard(d.requester, C.blue) : '') + (d.introNote ? quote(d.introNote, d.requester?.name) : ''),
      cta: { label: 'Review request', url: link(d.actionUrl, '/notifications') },
      footer: SETTINGS_NOTE,
    }),
  };
}

export interface ChatAcceptedEmailData { recipientName: string; other?: CardPerson | null; threadUrl: string }
export function generateChatAcceptedEmail(d: ChatAcceptedEmailData): Email {
  const who = d.other?.name || null;
  return {
    subject: subj(who ? `${who} accepted your connection request` : 'Your connection request was accepted'),
    html: renderEmail({
      preheader: 'Your private chat is open. Say hello.',
      banner: 'match', eyebrow: 'Request accepted', title: who ? `You are connected with ${who}` : 'You have a new connection',
      body: hi(d.recipientName) + p(`${who ? strong(who) : 'Your new connection'} accepted your connection request. Your private chat is open.`) +
        (d.other ? personCard(d.other) : '') + p('Introduce yourself and take the next step together.'),
      cta: { label: 'Open chat', url: link(d.threadUrl, '/chat') },
      footer: SETTINGS_NOTE,
    }),
  };
}

export interface ApplicationAcceptedEmailData { recipientName: string; employer?: CardPerson | null; jobTitle?: string | null; threadUrl: string }
export function generateApplicationAcceptedEmail(d: ApplicationAcceptedEmailData): Email {
  const role = (d.jobTitle || '').trim();
  const who = d.employer?.name || null;
  return {
    subject: subj(role ? `Your application for ${role} was accepted` : 'Your application was accepted'),
    html: renderEmail({
      preheader: who ? `${who} wants to talk with you.` : 'The employer wants to talk with you.',
      banner: 'match', eyebrow: 'Application accepted', title: role ? `Good news about ${role}` : 'Good news about your application',
      body: hi(d.recipientName) + p(`${who ? strong(who) : 'The employer'} accepted your application${role ? ` for ${strong(role)}` : ''} and opened a chat with you.`) +
        (d.employer ? personCard(d.employer) : '') + p('Reply soon while you are top of mind, and ask what the next step is.'),
      cta: { label: 'Open chat', url: link(d.threadUrl, '/chat') },
      footer: SETTINGS_NOTE,
    }),
  };
}

export interface NewMessageEmailData { recipientName: string; sender?: CardPerson | null; messagePreview: string; threadUrl: string }
export function generateNewMessageEmail(d: NewMessageEmailData): Email {
  const who = d.sender?.name || 'Someone on Lansa';
  const preview = d.messagePreview.trim();
  return {
    subject: subj(`New message from ${who}`),
    html: renderEmail({
      preheader: preview.slice(0, 90) || `${who} sent you a message on Lansa.`,
      banner: 'message', eyebrow: 'New message', title: `${who} sent you a message`,
      body: hi(d.recipientName) + (preview ? quote(preview.length > 160 ? `${preview.slice(0, 160)}…` : preview, who) : p(`${strong(who)} is waiting for your reply.`)),
      cta: { label: 'Reply in Lansa', url: link(d.threadUrl, '/chat') },
      footer: SETTINGS_NOTE,
    }),
  };
}

// ─── Interest and matches ─────────────────────────────────────────────────────

export interface EmployerInterestEmailData { recipientName: string; employer?: CardPerson | null; dashboardUrl: string }
export function generateEmployerInterestEmail(d: EmployerInterestEmailData): Email {
  const who = d.employer?.name || null;
  return {
    subject: subj(who ? `${who} is interested in your profile` : 'An employer is interested in your profile'),
    html: renderEmail({
      preheader: 'Review the company and decide whether to connect.',
      banner: 'interest', eyebrow: 'Employer interest', title: who ? `${who} likes your profile` : 'An employer likes your profile',
      body: hi(d.recipientName) + p(`${who ? strong(who) : 'An employer on Lansa'} looked at your profile and wants to connect with you.`) +
        (d.employer ? personCard(d.employer, C.coral) : '') + callout('If you connect back, you match and a private chat opens right away.'),
      cta: { label: 'See who is interested', url: link(d.dashboardUrl) },
      footer: SETTINGS_NOTE,
    }),
  };
}

export function generateEmployerNudgeEmail(d: EmployerInterestEmailData): Email {
  const who = d.employer?.name || null;
  return {
    subject: subj(who ? `${who} sent you Super Interest` : 'An employer sent you Super Interest'),
    html: renderEmail({
      preheader: 'Super Interest means they really want to talk to you.',
      banner: 'interest', eyebrow: 'Super Interest', title: who ? `${who} really wants to connect` : 'An employer really wants to connect',
      body: hi(d.recipientName) + p(`${who ? strong(who) : 'An employer on Lansa'} sent you ${strong('Super Interest')}. Employers use it for the candidates they are most excited about.`) +
        (d.employer ? personCard(d.employer, C.mango) : '') + callout('Answer while the interest is fresh. Connecting back opens a private chat.', C.mango),
      cta: { label: 'See who is interested', url: link(d.dashboardUrl) },
      footer: SETTINGS_NOTE,
    }),
  };
}

export interface MatchCreatedEmailData { recipientName: string; recipientIsEmployer?: boolean; other?: CardPerson | null; threadUrl: string }
export function generateMatchCreatedEmail(d: MatchCreatedEmailData): Email {
  const who = (d.other?.name || '').trim() || null;
  const fallback = d.recipientIsEmployer ? 'a candidate' : 'an employer';
  return {
    subject: subj(who ? `You and ${who} matched on Lansa` : `You matched with ${fallback} on Lansa`),
    html: renderEmail({
      preheader: 'You both said yes. Your private chat is open.',
      banner: 'match', eyebrow: "It's a match", title: who ? `You and ${who} matched` : `You matched with ${fallback}`,
      body: hi(d.recipientName) + p(`You and ${who ? strong(who) : fallback} both showed interest, so a private chat is now open between you.`) +
        (d.other && who ? personCard(d.other) : '') +
        p(d.recipientIsEmployer ? 'Say hello and tell them about the role you have in mind.' : 'Say hello, ask about the role and make a good first impression.'),
      cta: { label: 'Open chat', url: link(d.threadUrl, '/chat') },
      footer: SETTINGS_NOTE,
    }),
  };
}

// ─── Hiring ───────────────────────────────────────────────────────────────────

export interface JobApplicationEmailData { recipientName: string; applicant?: CardPerson | null; jobTitle: string; coverNote?: string | null; applicantsUrl: string }
export function generateJobApplicationEmail(d: JobApplicationEmailData): Email {
  const who = d.applicant?.name || 'A candidate';
  const role = d.jobTitle.trim() || 'your vacancy';
  return {
    subject: subj(`${who} applied for ${role}`),
    html: renderEmail({
      preheader: 'Review the application in your hiring workspace.',
      banner: 'hiring', eyebrow: 'New application', title: `${who} applied for ${role}`,
      body: hi(d.recipientName) + p(`${strong(who)} applied for ${strong(role)}.`) + (d.applicant ? personCard(d.applicant, C.blue) : '') +
        (d.coverNote ? quote(d.coverNote.length > 220 ? `${d.coverNote.slice(0, 220)}…` : d.coverNote, who) : '') +
        p('Open the application to see their full profile and decide on the next step.'),
      cta: { label: 'View application', url: link(d.applicantsUrl, '/employer-dashboard?tab=jobs') },
      footer: 'You are receiving this because you posted this vacancy on Lansa.',
    }),
  };
}
