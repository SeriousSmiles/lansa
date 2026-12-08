export type JobSwipeDirection = 'left' | 'right';

export interface JobSwipeHistoryRow {
  job_listing_id: string | null;
  direction: JobSwipeDirection;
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
