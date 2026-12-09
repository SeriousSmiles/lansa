export type JobSwipeDirection = 'left' | 'right';

export interface JobSwipeHistoryRow {
  job_listing_id: string | null;
  direction: JobSwipeDirection;
  created_at?: string | null;
}

/** Only saved vacancies stay out of Discover on a later visit; passes are reusable. */
export function savedJobIdsFromSwipes(rows: JobSwipeHistoryRow[]): Set<string> {
  return new Set(
    rows
      .filter((row) => row.direction === 'right' && Boolean(row.job_listing_id))
      .map((row) => row.job_listing_id as string)
  );
}

/** Put the undone vacancy back at the front without duplicating it. */
export function restoreJobToDeck<T extends { id: string }>(deck: T[], job: T): T[] {
  return [job, ...deck.filter((item) => item.id !== job.id)];
}

export function withoutId(ids: Set<string>, id: string): Set<string> {
  const next = new Set(ids);
  next.delete(id);
  return next;
}

/**
 * Deck order for one visit: vacancies never decided on come first (feed order),
 * then skipped ones, longest-ago skip first. Saved and applied vacancies stay out.
 */
export function orderDeckForVisit<T extends { id: string; user_application_status?: string | null }>(
  jobs: T[],
  history: JobSwipeHistoryRow[],
): T[] {
  const saved = savedJobIdsFromSwipes(history);
  const skippedAt = new Map<string, number>();
  for (const row of history) {
    if (row.direction !== 'left' || !row.job_listing_id) continue;
    const at = row.created_at ? Date.parse(row.created_at) : 0;
    skippedAt.set(row.job_listing_id, Number.isNaN(at) ? 0 : at);
  }
  const open = jobs.filter((job) => !saved.has(job.id) && !job.user_application_status);
  const fresh = open.filter((job) => !skippedAt.has(job.id));
  const skipped = open
    .filter((job) => skippedAt.has(job.id))
    .map((job, index) => ({ job, index }))
    .sort((a, b) => skippedAt.get(a.job.id)! - skippedAt.get(b.job.id)! || a.index - b.index)
    .map((entry) => entry.job);
  return [...fresh, ...skipped];
}
