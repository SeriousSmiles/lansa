/** Profile QR sharing is separate from the onboarding career-plan page. */
export const PROFILE_QR_ACTION = 'share-qr';
export const PROFILE_QR_DESTINATION = `/profile?action=${PROFILE_QR_ACTION}`;

export function profileQrUrl(userId: string, name?: string | null) {
  const slug = (name || 'user').toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') || 'user';
  return `https://lansa.online/profile/share/${slug}-${userId}`;
}