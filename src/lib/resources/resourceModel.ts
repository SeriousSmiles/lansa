/** Pure rules and types for LANSA Resources (guides + practice). No React, no images. */
export type ResourceTone = 'blue' | 'mango' | 'lagoon' | 'coral';
export type PillarId = 'service' | 'bar' | 'rooms' | 'career';

export interface Pillar { id: PillarId; label: string; blurb: string; tone: ResourceTone }

export interface Phrase { en: string; pap: string; nl: string; es: string }

export type Block =
  | { type: 'steps'; items: { title: string; text: string }[] }
  | { type: 'list'; items: string[] }
  | { type: 'dodont'; do: string[]; dont: string[] }
  | { type: 'table'; head: string[]; rows: string[][] }
  | { type: 'tip'; label: string; text: string }
  | { type: 'facts'; items: { value: string; label: string }[] }
  | { type: 'phrases'; items: Phrase[] };

export interface GuideSection { title: string; intro?: string; blocks: Block[] }

export interface ChoiceOption { text: string; points: number; feedback?: string }
export interface ChoiceQuestion { context?: string; prompt: string; options: ChoiceOption[]; why?: string }

interface ExerciseBase { title: string; intro: string; minutes: number }
export type Exercise =
  | (ExerciseBase & { kind: 'choice'; mode: 'quiz' | 'scenario'; questions: ChoiceQuestion[] })
  | (ExerciseBase & { kind: 'order'; items: string[] })
  | (ExerciseBase & { kind: 'spot'; scene: string; statements: { text: string; wrong: boolean; why: string }[] });

export interface Resource {
  slug: string;
  pillar: PillarId;
  title: string;
  kicker: string;
  summary: string;
  readMinutes: number;
  takeaways: string[];
  sections: GuideSection[];
  exercise: Exercise;
  /** Small print shown under the guide and in the PDF. */
  note?: string;
}

/** A practice counts as passed from 80% of the points. */
export const PASS_RATIO = 0.8;

export function isPass(score: number, total: number): boolean {
  return total > 0 && score / total >= PASS_RATIO;
}

/** Highest points a member can reach in an exercise. */
export function exerciseTotal(ex: Exercise): number {
  if (ex.kind === 'choice') return ex.questions.reduce((sum, q) => sum + Math.max(...q.options.map((o) => o.points)), 0);
  if (ex.kind === 'order') return ex.items.length;
  return ex.statements.length;
}

/** Order practice: one point per step, minus one for every wrong tap, never below zero. */
export function orderScore(steps: number, wrongTaps: number): number {
  return Math.max(0, steps - wrongTaps);
}

/** Spot practice: one point for every statement judged correctly (flagged if wrong, left alone if right). */
export function spotScore(statements: { wrong: boolean }[], flagged: ReadonlySet<number>): number {
  return statements.reduce((sum, s, i) => sum + (s.wrong === flagged.has(i) ? 1 : 0), 0);
}

export interface ProgressRecord { best_score: number; total: number; passed: boolean; completed_at: string | null }

/** A new attempt never lowers a saved result: the best score stays, and a pass stays a pass. */
export function mergeAttempt(prev: ProgressRecord | null | undefined, score: number, total: number, now: string): ProgressRecord {
  const passedNow = isPass(score, total);
  if (!prev) return { best_score: score, total, passed: passedNow, completed_at: passedNow ? now : null };
  const better = prev.total !== total || score > prev.best_score;
  return {
    best_score: better ? score : prev.best_score,
    total,
    passed: prev.passed || passedNow,
    completed_at: prev.completed_at ?? (passedNow ? now : null),
  };
}

/** Deterministic phrase quiz: each question asks for one phrase in one language, with two other phrases as distractors. */
export function phraseQuestions(phrases: Phrase[], count: number): ChoiceQuestion[] {
  const langs: { key: 'pap' | 'nl' | 'es'; label: string }[] = [
    { key: 'pap', label: 'Papiamentu' }, { key: 'nl', label: 'Dutch' }, { key: 'es', label: 'Spanish' },
  ];
  const n = phrases.length;
  return Array.from({ length: Math.min(count, n) }, (_, i) => {
    const idx = (i * 3 + 1) % n;
    const lang = langs[i % langs.length];
    const picks = [idx, (idx + 5) % n, (idx + 11) % n];
    const options = picks.map((p, k) => ({ text: phrases[p][lang.key], points: k === 0 ? 1 : 0 }));
    const shift = i % 3;
    const rotated = [...options.slice(shift), ...options.slice(0, shift)];
    return {
      prompt: `How do you say "${phrases[idx].en}" in ${lang.label}?`,
      options: rotated,
      why: `"${phrases[idx].en}" is "${phrases[idx][lang.key]}" in ${lang.label}.`,
    };
  });
}
