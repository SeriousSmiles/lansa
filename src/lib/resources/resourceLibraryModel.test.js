import { describe, it, expect } from 'vitest';
import { filterLibrary, splitShelves, usedTopics, fileKindOf, documentProblem, guideScenario, INDUSTRIES, MAX_DOCUMENT_BYTES, canAddDocument, scenarioTone, SCENARIOS } from './resourceLibraryModel';

const items = [
  { key: 'g1', kind: 'guide', source: 'lansa', title: 'Table and Tray Etiquette', summary: 'Serve like a pro', industry: 'hospitality', scenario: 'customers' },
  { key: 'v1', kind: 'video', source: 'lansa', title: 'Own your morning', summary: null, industry: null, scenario: 'growing', keywords: 'Mindset' },
  { key: 'd1', kind: 'document', source: 'mentor', title: 'Interview checklist', summary: 'Print it', industry: 'retail', scenario: 'getting-hired', createdAt: '2026-01-01' },
  { key: 'v2', kind: 'video', source: 'mentor', title: 'Cash desk basics', summary: null, industry: 'retail', scenario: 'on-the-job', createdAt: '2026-03-01' },
];

describe('resources library', () => {
  it('keeps LANSA-made items on the recommended shelf and mentor items beside it, newest first', () => {
    const { lansa, mentors } = splitShelves(items);
    expect(lansa.map((i) => i.key)).toEqual(['g1', 'v1']);
    expect(mentors.map((i) => i.key)).toEqual(['v2', 'd1']);
  });
  it('filters by type, industry and situation together', () => {
    expect(filterLibrary(items, { industry: 'retail' }).map((i) => i.key)).toEqual(['d1', 'v2']);
    expect(filterLibrary(items, { industry: 'retail', kind: 'document' }).map((i) => i.key)).toEqual(['d1']);
    expect(filterLibrary(items, { scenario: 'customers', kind: 'video' })).toEqual([]);
  });
  it('leaves unlabelled items out once an industry is chosen', () => {
    expect(filterLibrary(items, { industry: 'hospitality' }).map((i) => i.key)).toEqual(['g1']);
  });
  it('searches titles, summaries, categories and topic names', () => {
    expect(filterLibrary(items, { q: 'mindset' }).map((i) => i.key)).toEqual(['v1']);
    expect(filterLibrary(items, { q: 'retail checklist' }).map((i) => i.key)).toEqual(['d1']);
  });
  it('only offers topics that have something in them, plus the chosen one', () => {
    expect(usedTopics(INDUSTRIES, items, 'industry', null).map((o) => o.id)).toEqual(['hospitality', 'retail']);
    expect(usedTopics(INDUSTRIES, items, 'industry', 'care').map((o) => o.id)).toEqual(['hospitality', 'retail', 'care']);
  });
  it('gives every situation its own colour and leaves unlabelled items plain', () => {
    expect(new Set(SCENARIOS.map((o) => o.tone)).size).toBe(SCENARIOS.length);
    expect(scenarioTone('customers')).toBe('coral');
    expect(scenarioTone(null)).toBe('none');
  });
  it('places each LANSA guide in a situation', () => {
    expect(guideScenario('land-a-hospitality-role', 'career')).toBe('getting-hired');
    expect(guideScenario('tips-and-shifts', 'career')).toBe('first-days');
  });
});

describe('mentor documents', () => {
  it('accepts document files only', () => {
    expect(fileKindOf('Plan.PDF')).toBe('pdf');
    expect(fileKindOf('cv-template.docx')).toBe('doc');
    expect(fileKindOf('deck.pptx')).toBe('slides');
    expect(fileKindOf('lesson.mp4')).toBeNull();
    expect(fileKindOf('game.html')).toBeNull();
  });
  it('refuses files over 20 MB, wrong types and titles that are too short', () => {
    const ok = { title: 'Interview checklist', fileName: 'a.pdf', fileSize: 1000 };
    expect(documentProblem(ok)).toBeNull();
    expect(documentProblem({ ...ok, fileSize: MAX_DOCUMENT_BYTES + 1 })).toMatch(/20 MB/);
    expect(documentProblem({ ...ok, fileName: 'a.zip' })).toMatch(/PDF/);
    expect(documentProblem({ ...ok, title: 'ab' })).toMatch(/title/);
    expect(documentProblem({ ...ok, fileName: null })).toMatch(/Choose a file/);
  });
  it('limits documents by plan: Free 1, Starter 3, Pro unlimited', () => {
    expect(canAddDocument('free', 0)).toBe(true);
    expect(canAddDocument('free', 1)).toBe(false);
    expect(canAddDocument(null, 1)).toBe(false);
    expect(canAddDocument('starter', 2)).toBe(true);
    expect(canAddDocument('starter', 3)).toBe(false);
    expect(canAddDocument('pro', 500)).toBe(true);
  });
});
