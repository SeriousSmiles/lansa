/** Pure rules for the Content (videos) page: ordering, filtering and labels. */
export interface LibraryVideo {
  id: string;
  title: string;
  description?: string | null;
  category?: string | null;
  education_type?: string | null;
  transformation_promise?: string | null;
  duration_seconds?: number | null;
  is_promoted?: boolean | null;
  created_at: string;
}
export interface VideoMark { saved: boolean; watched: boolean }
export type MarkMap = Record<string, VideoMark>;
export type ShowFilter = 'all' | 'saved' | 'unwatched';

export const parseShow = (v: string | null): ShowFilter => (v === 'saved' || v === 'unwatched' ? v : 'all');

/** Featured videos first, then newest first. */
export function orderVideos<T extends LibraryVideo>(videos: T[]): T[] {
  return [...videos].sort((a, b) => Number(!!b.is_promoted) - Number(!!a.is_promoted) || b.created_at.localeCompare(a.created_at));
}

/** Distinct categories in alphabetical order. */
export function categoriesOf(videos: LibraryVideo[]): string[] {
  return [...new Set(videos.map((v) => v.category?.trim()).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b));
}

export function filterVideos<T extends LibraryVideo>(videos: T[], f: { q?: string; category?: string | null; show?: ShowFilter }, marks: MarkMap = {}): T[] {
  const words = (f.q ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  return videos.filter((v) => {
    if (f.category && v.category?.trim() !== f.category) return false;
    if (f.show === 'saved' && !marks[v.id]?.saved) return false;
    if (f.show === 'unwatched' && marks[v.id]?.watched) return false;
    if (!words.length) return true;
    const hay = [v.title, v.category, v.education_type, v.transformation_promise, v.description].filter(Boolean).join(' ').toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

/** The video after the current one in the list, wrapping to the start; null when there is no other video. */
export function nextVideo<T extends LibraryVideo>(list: T[], currentId: string | null | undefined): T | null {
  if (list.length < 2) return null;
  const i = list.findIndex((v) => v.id === currentId);
  return list[(i + 1) % list.length];
}

export function durationLabel(seconds: number | null | undefined): string | null {
  if (!seconds || seconds <= 0) return null;
  const mins = Math.max(1, Math.round(seconds / 60));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60), m = mins % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}
