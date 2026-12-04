import uocKonekta from '@/assets/events/uoc-konekta-hosts.webp.asset.json';

/** Approved, unchanged organizer lockups shared by invitations and listing cards. */
const HOST_MARKS: Record<string, { src: string; alt: string }> = {
  uoc_konekta: { src: uocKonekta.url, alt: 'University of Curaçao and Konektá' },
};

export const eventHostMark = (key?: string | null) => key ? HOST_MARKS[key] ?? null : null;