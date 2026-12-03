import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { MAX_QUESTIONS, QUESTION_TYPES, newQuestionId, type EventQuestion, type QuestionType } from '@/lib/events/eventModel';

export function QuestionSetEditor({ value, onChange, label }: { value: EventQuestion[]; onChange: (q: EventQuestion[]) => void; label: string }) {
  const set = (i: number, p: Partial<EventQuestion>) => onChange(value.map((q, j) => (j === i ? { ...q, ...p } : q)));
  const move = (i: number, d: number) => { const a = [...value]; const [x] = a.splice(i, 1); a.splice(i + d, 0, x); onChange(a); };
  return (
    <div className="space-y-3">
      {value.length === 0 && <p className="text-sm text-muted-foreground">No questions. {label} go straight to the account step.</p>}
      {value.map((q, i) => (
        <div key={q.id} className="min-w-0 space-y-3 rounded-2xl border border-border bg-card p-4">
          <div className="flex min-w-0 flex-wrap gap-2">
            <Input aria-label={`Question ${i + 1}`} className="min-w-0 flex-1 basis-60" maxLength={200} value={q.label} placeholder="Question" onChange={(e) => set(i, { label: e.target.value })} />
            <select aria-label={`Question ${i + 1} type`} className="h-10 rounded-md border border-input bg-background px-3 text-sm" value={q.type}
              onChange={(e) => { const t = e.target.value as QuestionType; set(i, { type: t, options: t.includes('choice') ? (q.options?.length ? q.options : ['', '']) : undefined }); }}>
              {QUESTION_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          {(q.type === 'single_choice' || q.type === 'multi_choice') && (
            <div className="space-y-2">
              {(q.options || []).map((o, k) => (
                <div key={k} className="flex gap-2">
                  <Input aria-label={`Option ${k + 1}`} value={o} maxLength={80} placeholder={`Option ${k + 1}`} onChange={(e) => set(i, { options: q.options!.map((x, m) => (m === k ? e.target.value : x)) })} />
                  <Button type="button" variant="ghost" size="icon" aria-label="Remove option" onClick={() => set(i, { options: q.options!.filter((_, m) => m !== k) })}><Trash2 className="h-4 w-4" /></Button>
                </div>
              ))}
              {(q.options?.length || 0) < 10 && <Button type="button" variant="outline" size="sm" onClick={() => set(i, { options: [...(q.options || []), ''] })}><Plus className="h-4 w-4" /> Option</Button>}
            </div>
          )}
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-sm"><Switch checked={!!q.required} onCheckedChange={(v) => set(i, { required: v })} /> Required</label>
            <span className="flex-1" />
            <Button type="button" variant="ghost" size="icon" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></Button>
            <Button type="button" variant="ghost" size="icon" aria-label="Move down" disabled={i === value.length - 1} onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></Button>
            <Button type="button" variant="ghost" size="icon" aria-label="Delete question" onClick={() => onChange(value.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
          </div>
        </div>
      ))}
      {value.length < MAX_QUESTIONS && <Button type="button" variant="outline" onClick={() => onChange([...value, { id: newQuestionId(value), label: '', type: 'short_text', required: false }])}><Plus className="h-4 w-4" /> Add question</Button>}
    </div>
  );
}
