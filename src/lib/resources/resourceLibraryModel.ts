/** Pure rules for the Resources library: one topic list, one item shape, one filter. No React. */
export type TopicTone = 'blue' | 'lagoon' | 'coral' | 'mango' | 'sun';
export interface TopicOption { id: string; label: string; tone?: TopicTone }

export const INDUSTRIES: TopicOption[] = [
  { id: 'hospitality', label: 'Hospitality and tourism' },
  { id: 'retail', label: 'Retail and sales' },
  { id: 'office', label: 'Office and admin' },
  { id: 'technical', label: 'Technical and trades' },
  { id: 'digital', label: 'Digital and IT' },
  { id: 'care', label: 'Care and wellbeing' },
];

/** Each situation owns one colour, used for its filter chip and every card in it. */
export const SCENARIOS: TopicOption[] = [
  { id: 'getting-hired', label: 'Getting hired', tone: 'blue' },
  { id: 'first-days', label: 'Starting a new job', tone: 'lagoon' },
  { id: 'customers', label: 'Serving guests and customers', tone: 'coral' },
  { id: 'on-the-job', label: 'Skills on the job', tone: 'mango' },
  { id: 'growing', label: 'Growing your career', tone: 'sun' },
];

/** The colour a card wears: its situation's, or none when it has no situation. */
export const scenarioTone = (id: string | null | undefined): TopicTone | 'none' => SCENARIOS.find((o) => o.id === id)?.tone ?? 'none';

export type LibraryKind = 'guide' | 'document' | 'video';
export const KINDS: { id: LibraryKind; label: string; one: string }[] = [
  { id: 'guide', label: 'Guides', one: 'Guide' },
  { id: 'document', label: 'Documents', one: 'Document' },
  { id: 'video', label: 'Videos', one: 'Video' },
];

export const parseKind = (v: string | null): LibraryKind | null => (KINDS.some((k) => k.id === v) ? (v as LibraryKind) : null);
export const parseTopic = (list: TopicOption[], v: string | null): string | null => (list.some((o) => o.id === v) ? v : null);
export const topicLabel = (list: TopicOption[], id: string | null | undefined): string | null => list.find((o) => o.id === id)?.label ?? null;

/** Where each LANSA guide topic sits in the shared situations. */
const PILLAR_SCENARIO: Record<string, string> = { service: 'customers', bar: 'on-the-job', rooms: 'on-the-job', career: 'getting-hired' };
const GUIDE_SCENARIO: Record<string, string> = { 'tips-and-shifts': 'first-days' };
export const guideScenario = (slug: string, pillar: string): string => GUIDE_SCENARIO[slug] ?? PILLAR_SCENARIO[pillar] ?? 'on-the-job';

export interface LibraryItem {
  key: string;
  kind: LibraryKind;
  /** Only what LANSA itself made or added is "Recommended by LANSA". */
  source: 'lansa' | 'mentor';
  title: string;
  summary: string | null;
  industry: string | null;
  scenario: string | null;
  mentorId?: string | null;
  createdAt?: string | null;
  /** Extra words the search should match, such as a category. */
  keywords?: string | null;
}

export interface LibraryFilter { q?: string; kind?: LibraryKind | null; industry?: string | null; scenario?: string | null }

/** A filter only shows items that carry that exact label; unlabelled items appear when the filter is off. */
export function filterLibrary<T extends LibraryItem>(items: T[], f: LibraryFilter): T[] {
  const words = (f.q ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  return items.filter((it) => {
    if (f.kind && it.kind !== f.kind) return false;
    if (f.industry && it.industry !== f.industry) return false;
    if (f.scenario && it.scenario !== f.scenario) return false;
    if (!words.length) return true;
    const hay = [it.title, it.summary, it.keywords, topicLabel(INDUSTRIES, it.industry), topicLabel(SCENARIOS, it.scenario)].filter(Boolean).join(' ').toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

/** LANSA's own work first as its own shelf, everything from mentors and teachers beside it, newest first. */
export function splitShelves<T extends LibraryItem>(items: T[]): { lansa: T[]; mentors: T[] } {
  const mentors = items.filter((it) => it.source === 'mentor')
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  return { lansa: items.filter((it) => it.source === 'lansa'), mentors };
}

/** Options that have at least one item, plus the chosen one so it can always be switched off. */
export function usedTopics(list: TopicOption[], items: LibraryItem[], field: 'industry' | 'scenario', active: string | null): TopicOption[] {
  const used = new Set(items.map((it) => it[field]));
  return list.filter((o) => used.has(o.id) || o.id === active);
}

export type FileKind = 'pdf' | 'doc' | 'slides' | 'sheet';
export const FILE_KIND_LABEL: Record<FileKind, string> = { pdf: 'PDF', doc: 'Word', slides: 'Slides', sheet: 'Sheet' };
export const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024;
export const DOCUMENT_ACCEPT = '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx';

/** Documents only: PDF, Word, PowerPoint and Excel. Anything else is refused. */
export function fileKindOf(fileName: string): FileKind | null {
  const ext = fileName.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1];
  if (ext === 'pdf') return 'pdf';
  if (ext === 'doc' || ext === 'docx') return 'doc';
  if (ext === 'ppt' || ext === 'pptx') return 'slides';
  if (ext === 'xls' || ext === 'xlsx') return 'sheet';
  return null;
}

export function fileSizeLabel(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, '')} MB`;
}

/** Why a document cannot be shared, or null when it can. */
export function documentProblem(input: { title: string; description?: string; fileName?: string | null; fileSize?: number | null }): string | null {
  const title = input.title.trim();
  if (title.length < 3 || title.length > 120) return 'Give the document a title of 3 to 120 characters.';
  if ((input.description ?? '').trim().length > 600) return 'Keep the description to 600 characters or fewer.';
  if (input.fileName == null) return 'Choose a file to share.';
  if (!fileKindOf(input.fileName)) return 'Only PDF, Word, PowerPoint and Excel files can be shared.';
  if (!input.fileSize || input.fileSize > MAX_DOCUMENT_BYTES) return 'The file must be 20 MB or smaller.';
  return null;
}

/** Documents a mentor may keep on each plan, drafts included; mirrored by check_mentor_document_limit in the database. */
export const DOCUMENT_LIMITS: Record<'free' | 'starter' | 'pro', number> = { free: 1, starter: 3, pro: Infinity };
export const documentLimit = (tier: string | null | undefined): number => DOCUMENT_LIMITS[(tier ?? 'free') as 'free'] ?? DOCUMENT_LIMITS.free;
export const canAddDocument = (tier: string | null | undefined, count: number): boolean => count < documentLimit(tier);
