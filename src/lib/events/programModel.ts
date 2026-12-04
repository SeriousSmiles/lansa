/** Structured event program stored as plain text lines: "HH:MM | Title | Details". Older free-text lines still parse. */
export interface ProgramItem { time: string; title: string; details: string }

const TIME = /^([01]?\d|2[0-3])[:.]([0-5]\d)$/;
const LEADING = /^([01]?\d|2[0-3])[:.]([0-5]\d)\s+(.*)$/;

const pad = (h: string, m: string) => `${h.padStart(2, '0')}:${m}`;

export function parseProgram(text: string | null | undefined): ProgramItem[] {
  return (text || '').split(/\n+/).map((l) => l.trim()).filter(Boolean).map((line) => {
    if (line.includes('|')) {
      const [t = '', title = '', ...rest] = line.split('|').map((s) => s.trim());
      const m = t.match(TIME);
      return m ? { time: pad(m[1], m[2]), title, details: rest.join(' | ') } : { time: '', title: [t, title].filter(Boolean).join(' '), details: rest.join(' | ') };
    }
    const m = line.match(LEADING);
    return m ? { time: pad(m[1], m[2]), title: m[3], details: '' } : { time: '', title: line, details: '' };
  });
}

export function serializeProgram(items: ProgramItem[]): string {
  return items
    .map((i) => ({ time: i.time.trim(), title: i.title.replace(/[|\n]/g, ' ').trim(), details: i.details.replace(/[|\n]/g, ' ').trim() }))
    .filter((i) => i.title)
    .map((i) => [i.time, i.title, i.details].join(' | ').replace(/( \| )+$/, ''))
    .join('\n');
}
