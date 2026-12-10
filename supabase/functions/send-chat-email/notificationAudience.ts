/** Notification kinds that send an email. Anything else stays in-app only. */
export const EMAILED_TYPES = [
  'chat_request_received', 'chat_request_accepted', 'message_received',
  'employer_interest_received', 'employer_nudge_received', 'match_created', 'job_application_received',
] as const;

/** The account the notification is about, from whichever key its creator used. */
export function otherPartyId(type: string, metadata: Record<string, unknown> | null | undefined): string | null {
  const m = metadata || {};
  const pick = type === 'employer_interest_received' || type === 'employer_nudge_received'
    ? m.employer_id
    : m.other_user_id ?? m.applicant_id ?? m.requester_id ?? m.sender_id;
  return typeof pick === 'string' && pick ? pick : null;
}

/**
 * Decides whether this person should get an email for this notification.
 * In-app notifications are unaffected; this only stops emails that would confuse the receiver.
 */
export function shouldSendAudienceNotification(
  type: string,
  recipientId: string,
  otherUserId: unknown,
  recipientType: string | null,
  senderType: string | null,
  metadata?: Record<string, unknown> | null,
): boolean {
  // The person who accepted a request already knows; only the other side is told by email.
  if (metadata?.skip_email === true) return false;
  if (otherUserId === recipientId) return false;
  if (type === 'match_created') return typeof otherUserId === 'string' && !!otherUserId;
  if (type === 'employer_interest_received' || type === 'employer_nudge_received') {
    return recipientType === 'job_seeker' && senderType === 'employer' && typeof otherUserId === 'string';
  }
  // Applications are for the hiring side only, never a job seeker account.
  if (type === 'job_application_received') return recipientType === 'employer';
  return true;
}
