import { describe, it, expect } from 'vitest';
import { isPass, exerciseTotal, orderScore, spotScore, mergeAttempt, phraseQuestions } from './resourceModel';
import { HOSPITALITY_RESOURCES, PHRASES, PILLARS } from './hospitalityResources';

describe('practice scoring', () => {
  it('passes a practice from 80% of the points', () => {
    expect(isPass(8, 10)).toBe(true);
    expect(isPass(7, 10)).toBe(false);
    expect(isPass(0, 0)).toBe(false);
  });
  it('takes one point off per wrong tap in an order practice, never below zero', () => {
    expect(orderScore(9, 0)).toBe(9);
    expect(orderScore(9, 2)).toBe(7);
    expect(orderScore(9, 30)).toBe(0);
  });
  it('scores a spot practice on every statement judged correctly', () => {
    const st = [{ wrong: true }, { wrong: false }, { wrong: true }];
    expect(spotScore(st, new Set([0, 2]))).toBe(3);
    expect(spotScore(st, new Set([0, 1]))).toBe(1);
  });
  it('keeps the best score and never takes back a pass', () => {
    const first = mergeAttempt(null, 9, 10, 't1');
    expect(first).toEqual({ best_score: 9, total: 10, passed: true, completed_at: 't1' });
    const worse = mergeAttempt(first, 4, 10, 't2');
    expect(worse).toEqual(first);
    const failed = mergeAttempt(null, 5, 10, 't1');
    expect(failed.passed).toBe(false);
    expect(mergeAttempt(failed, 8, 10, 't3')).toEqual({ best_score: 8, total: 10, passed: true, completed_at: 't3' });
  });
});

describe('hospitality catalogue', () => {
  it('has nine resources with unique slugs in known pillars', () => {
    expect(HOSPITALITY_RESOURCES).toHaveLength(9);
    expect(new Set(HOSPITALITY_RESOURCES.map((r) => r.slug)).size).toBe(9);
    const ids = PILLARS.map((p) => p.id);
    HOSPITALITY_RESOURCES.forEach((r) => expect(ids).toContain(r.pillar));
  });
  it('contains no em dashes anywhere in the copy', () => {
    expect(JSON.stringify(HOSPITALITY_RESOURCES)).not.toContain('\u2014');
  });
  it('gives every choice question exactly one best answer', () => {
    HOSPITALITY_RESOURCES.forEach((r) => {
      expect(exerciseTotal(r.exercise)).toBeGreaterThan(0);
      if (r.exercise.kind !== 'choice') return;
      r.exercise.questions.forEach((qu) => {
        const max = Math.max(...qu.options.map((o) => o.points));
        expect(qu.options.filter((o) => o.points === max)).toHaveLength(1);
        expect(new Set(qu.options.map((o) => o.text)).size).toBe(qu.options.length);
      });
    });
  });
  it('builds phrase questions whose right answer is the asked phrase', () => {
    const qs = phraseQuestions(PHRASES, 10);
    expect(qs).toHaveLength(10);
    qs.forEach((qu) => {
      const right = qu.options.find((o) => o.points === 1);
      expect(qu.why).toContain(right.text);
    });
  });
});
