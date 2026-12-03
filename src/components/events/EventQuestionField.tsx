import type { AnswerValue, EventQuestion } from '@/lib/events/eventModel';

export function EventQuestionField({ q, value, onChange }: { q: EventQuestion; value: AnswerValue | undefined; onChange: (v: AnswerValue) => void }) {
  const label = <span>{q.label}{q.required ? '' : ' (optional)'}</span>;
  if (q.type === 'short_text') return <label className="ev-field">{label}<input maxLength={200} value={(value as string) || ''} onChange={(e) => onChange(e.target.value)} /></label>;
  if (q.type === 'long_text') return <label className="ev-field">{label}<textarea rows={3} maxLength={1000} value={(value as string) || ''} onChange={(e) => onChange(e.target.value)} /></label>;
  const opts = q.type === 'yes_no' ? ['Yes', 'No'] : q.options || [];
  const isOn = (o: string) => q.type === 'yes_no' ? value === (o === 'Yes') : q.type === 'multi_choice' ? Array.isArray(value) && value.includes(o) : value === o;
  const pick = (o: string) => {
    if (q.type === 'yes_no') onChange(o === 'Yes');
    else if (q.type === 'multi_choice') { const cur = Array.isArray(value) ? value : []; onChange(cur.includes(o) ? cur.filter((x) => x !== o) : [...cur, o]); }
    else onChange(o);
  };
  return (
    <fieldset className="ev-field">
      <legend>{label}</legend>
      <div className="ev-pills">{opts.map((o) => (
        <button key={o} type="button" aria-pressed={isOn(o)} className={`ev-pill${isOn(o) ? ' is-on' : ''}`} onClick={() => pick(o)}>{o}</button>
      ))}</div>
    </fieldset>
  );
}
