import { describe, it, expect } from 'vitest';
import { orderVideos, filterVideos, nextVideo, durationLabel, categoriesOf, parseShow } from './contentLibraryModel';

const vids = [
  { id: 'a', title: 'Build better habits', category: 'Mindset', created_at: '2026-01-01', description: 'Discipline and routine' },
  { id: 'b', title: 'Levels of thinking', category: 'Professional Growth', created_at: '2026-03-01' },
  { id: 'c', title: 'Interview basics', category: 'Mindset', created_at: '2026-02-01', is_promoted: true },
];

describe('content library', () => {
  it('shows featured videos first, then the newest', () => {
    expect(orderVideos(vids).map((v) => v.id)).toEqual(['c', 'b', 'a']);
  });
  it('searches every word across title, topic and description', () => {
    expect(filterVideos(vids, { q: 'habits discipline' }).map((v) => v.id)).toEqual(['a']);
    expect(filterVideos(vids, { q: 'habits interview' })).toEqual([]);
  });
  it('filters by topic, saved and not watched', () => {
    const marks = { a: { saved: true, watched: false }, b: { saved: false, watched: true } };
    expect(filterVideos(vids, { category: 'Mindset' }).map((v) => v.id)).toEqual(['a', 'c']);
    expect(filterVideos(vids, { show: 'saved' }, marks).map((v) => v.id)).toEqual(['a']);
    expect(filterVideos(vids, { show: 'unwatched' }, marks).map((v) => v.id)).toEqual(['a', 'c']);
  });
  it('moves to the next video and wraps at the end', () => {
    expect(nextVideo(vids, 'a').id).toBe('b');
    expect(nextVideo(vids, 'c').id).toBe('a');
    expect(nextVideo([vids[0]], 'a')).toBeNull();
  });
  it('labels durations in hours and minutes', () => {
    expect(durationLabel(132 * 60)).toBe('2 h 12 min');
    expect(durationLabel(17 * 60)).toBe('17 min');
    expect(durationLabel(null)).toBeNull();
  });
  it('lists topics once and ignores unknown show values', () => {
    expect(categoriesOf(vids)).toEqual(['Mindset', 'Professional Growth']);
    expect(parseShow('weird')).toBe('all');
  });
});
