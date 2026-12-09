import { describe, expect, test } from 'bun:test';
import { orderDeckForVisit, restoreJobToDeck, savedJobIdsFromSwipes, withoutId } from './jobSwipeDeckModel';

describe('vacancy swiper history', () => {
  test('passed vacancies return on later visits while saved vacancies stay excluded', () => {
    const ids = savedJobIdsFromSwipes([
      { job_listing_id: 'passed-job', direction: 'left' },
      { job_listing_id: 'saved-job', direction: 'right' },
      { job_listing_id: null, direction: 'right' },
    ]);
    expect(ids.has('passed-job')).toBe(false);
    expect(ids.has('saved-job')).toBe(true);
  });

  test('Undo restores the exact vacancy to the front, including an empty deck', () => {
    const job = { id: 'job-a', title: 'Chef' };
    expect(restoreJobToDeck([], job)).toEqual([job]);
    expect(restoreJobToDeck([{ id: 'job-b' }], job).map((item) => item.id)).toEqual(['job-a', 'job-b']);
    expect(restoreJobToDeck([job, { id: 'job-b' }], job).map((item) => item.id)).toEqual(['job-a', 'job-b']);
  });

  test('Undo clears parent exclusions so the restored card is not filtered out again', () => {
    const exclusions = new Set(['job-a', 'job-b']);
    const next = withoutId(exclusions, 'job-a');
    expect(next.has('job-a')).toBe(false);
    expect(next.has('job-b')).toBe(true);
    expect(exclusions.has('job-a')).toBe(true);
  });

  test('a new visit shows never-seen vacancies first, then skipped ones oldest skip first', () => {
    const jobs = [{ id: 'skipped-recent' }, { id: 'new-a' }, { id: 'skipped-old' }, { id: 'new-b' }];
    const deck = orderDeckForVisit(jobs, [
      { job_listing_id: 'skipped-recent', direction: 'left', created_at: '2026-12-07T10:00:00Z' },
      { job_listing_id: 'skipped-old', direction: 'left', created_at: '2026-11-01T10:00:00Z' },
    ]);
    expect(deck.map((job) => job.id)).toEqual(['new-a', 'new-b', 'skipped-old', 'skipped-recent']);
  });

  test('saved and applied vacancies never resurface in the deck', () => {
    const jobs = [
      { id: 'saved' },
      { id: 'applied', user_application_status: 'pending' },
      { id: 'skipped-then-applied', user_application_status: 'pending' },
      { id: 'skipped' },
    ];
    const deck = orderDeckForVisit(jobs, [
      { job_listing_id: 'saved', direction: 'right', created_at: '2026-12-01T10:00:00Z' },
      { job_listing_id: 'skipped-then-applied', direction: 'left', created_at: '2026-12-01T10:00:00Z' },
      { job_listing_id: 'skipped', direction: 'left', created_at: '2026-12-01T10:00:00Z' },
    ]);
    expect(deck.map((job) => job.id)).toEqual(['skipped']);
  });
});
