import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { parseProgram, serializeProgram, type ProgramItem } from '@/lib/events/programModel';

/** Row-based program editor (time, title, optional details) that saves the same text field guests read. */
export function ProgramEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [items, setItems] = useState<ProgramItem[]>(() => parseProgram(value));
  const last = useRef(value);
  useEffect(() => { if (value !== last.current) { last.current = value; setItems(parseProgram(value)); } }, [value]);
  const update = (next: ProgramItem[]) => { setItems(next); const s = serializeProgram(next); last.current = s; onChange(s); };
  const edit = (i: number, p: Partial<ProgramItem>) => update(items.map((it, j) => (j === i ? { ...it, ...p } : it)));

  return (
    <div className="grid gap-2">
      {items.map((it, i) => (
        <div key={i} className="ev-prog-row grid gap-2 rounded-xl border border-border p-3">
          <div className="flex items-center gap-2">
            <Input type="time" aria-label={`Item ${i + 1} time`} className="w-28 shrink-0" value={it.time} onChange={(e) => edit(i, { time: e.target.value })} />
            <Input aria-label={`Item ${i + 1} title`} maxLength={80} placeholder="e.g. Welcome" value={it.title} onChange={(e) => edit(i, { title: e.target.value })} />
            <Button type="button" variant="ghost" size="icon" aria-label={`Remove item ${i + 1}`} onClick={() => update(items.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
          </div>
          <Input aria-label={`Item ${i + 1} details`} maxLength={140} placeholder="Details (optional), e.g. Main lawn" value={it.details} onChange={(e) => edit(i, { details: e.target.value })} />
        </div>
      ))}
      <Button type="button" variant="outline" className="justify-self-start" onClick={() => setItems([...items, { time: '', title: '', details: '' }])}><Plus className="h-4 w-4" /> Add program item</Button>
    </div>
  );
}
