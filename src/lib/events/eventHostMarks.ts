import uocKonekta from '@/assets/events/uoc-konekta-lockup.webp.asset.json';
import campusEvening from '@/assets/events/lets-link-campus-evening.jpg.asset.json';

/** Approved organizer lockups (UoC uses its emblem with the logotype) shared by invitations and listing cards, with the event photo used when no cover is uploaded. */
const HOST_MARKS: Record<string, { src: string; alt: string; cover: string }> = {
  uoc_konekta: { src: uocKonekta.url, alt: 'University of Curaçao and Konektá', cover: campusEvening.url },
};

export const eventHostMark = (key?: string | null) => key ? HOST_MARKS[key] ?? null : null;
