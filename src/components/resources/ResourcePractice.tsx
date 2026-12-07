import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { LansaIcon } from '@/components/common/LansaIcon';
import { exerciseTotal, isPass, orderScore, spotScore, type Exercise } from '@/lib/resources/resourceModel';

type Done = (score: number) => void;

function ChoicePractice({ ex, onDone }: { ex: Extract<Exercise, { kind: 'choice' }>; onDone: Done }) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const question = ex.questions[index];
  const best = Math.max(...question.options.map((o) => o.points));
  const maxSoFar = ex.questions.slice(0, index + (picked === null ? 0 : 1)).reduce((s, x) => s + Math.max(...x.options.map((o) => o.points)), 0);
  const mood = maxSoFar ? Math.round((score / maxSoFar) * 100) : 100;
  const last = index === ex.questions.length - 1;

  const pick = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    setScore((s) => s + question.options[i].points);
  };
  const next = () => {
    if (last) return onDone(score);
    setIndex(index + 1);
    setPicked(null);
  };
  const feedback = picked === null ? null : question.options[picked].feedback ?? question.why;

  return (
    <div className="rs-ex">
      <div className="rs-ex-top">
        <span>{ex.mode === 'scenario' ? 'Moment' : 'Question'} {index + 1} of {ex.questions.length}</span>
        {ex.mode === 'scenario' && <span className="rs-mood" data-level={mood >= 80 ? 'good' : mood >= 50 ? 'ok' : 'low'}>Guest satisfaction {mood}%</span>}
      </div>
      <div className="rs-bar" role="progressbar" aria-valuemin={0} aria-valuemax={ex.questions.length} aria-valuenow={index + (picked === null ? 0 : 1)}>
        <span style={{ width: `${((index + (picked === null ? 0 : 1)) / ex.questions.length) * 100}%` }} />
      </div>
      {question.context && <p className="rs-ex-context">{question.context}</p>}
      <p className={question.prompt.startsWith('"') ? 'rs-ex-prompt rs-ex-quote' : 'rs-ex-prompt'}>{question.prompt}</p>
      <div className="rs-options" role="group" aria-label="Answers">
        {question.options.map((o, i) => {
          const state = picked === null ? undefined : o.points === best ? 'best' : i === picked ? (o.points > 0 ? 'ok' : 'poor') : 'idle';
          return (
            <button key={o.text} type="button" className="rs-option" data-state={state} disabled={picked !== null} onClick={() => pick(i)}>
              <span className="rs-option-key" aria-hidden>{String.fromCharCode(65 + i)}</span>
              <span>{o.text}</span>
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        {picked !== null && (
          <div className="rs-feedback" data-state={question.options[picked].points === best ? 'best' : question.options[picked].points > 0 ? 'ok' : 'poor'}>
            <strong>{question.options[picked].points === best ? 'Exactly right.' : question.options[picked].points > 0 ? 'Fine, but there is a stronger move.' : 'Not this one.'}</strong>
            {feedback && <p>{feedback}</p>}
          </div>
        )}
      </div>
      {picked !== null && <Button variant="primary" size="lg" onClick={next}>{last ? 'See my result' : 'Next'}<LansaIcon name="chevron" size={18} /></Button>}
    </div>
  );
}

function OrderPractice({ ex, onDone }: { ex: Extract<Exercise, { kind: 'order' }>; onDone: Done }) {
  /** Fixed shuffle so the list never starts in the right order and stays stable between renders. */
  const pool = useMemo(() => ex.items.map((text, i) => ({ text, i })).sort((a, b) => ((a.i * 5 + 3) % ex.items.length) - ((b.i * 5 + 3) % ex.items.length)), [ex.items]);
  const [placed, setPlaced] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [miss, setMiss] = useState<number | null>(null);
  const finished = placed === ex.items.length;

  const tap = (i: number) => {
    if (i === placed) { setPlaced(placed + 1); setMiss(null); }
    else { setWrong(wrong + 1); setMiss(i); }
  };

  return (
    <div className="rs-ex">
      <div className="rs-ex-top"><span>{placed} of {ex.items.length} steps placed</span><span>{wrong} wrong {wrong === 1 ? 'tap' : 'taps'}</span></div>
      <div className="rs-bar" role="progressbar" aria-valuemin={0} aria-valuemax={ex.items.length} aria-valuenow={placed}><span style={{ width: `${(placed / ex.items.length) * 100}%` }} /></div>
      {placed > 0 && (
        <ol className="rs-placed">{ex.items.slice(0, placed).map((t, i) => <li key={t}><span aria-hidden>{i + 1}</span>{t}</li>)}</ol>
      )}
      {!finished && (
        <>
          <p className="rs-ex-prompt">{placed === 0 ? 'What do you do first?' : 'What comes next?'}</p>
          <div className="rs-options" role="group" aria-label="Remaining steps">
            {pool.filter((p) => p.i >= placed).map((p) => (
              <button key={p.text} type="button" className="rs-option" data-state={miss === p.i ? 'poor' : undefined} onClick={() => tap(p.i)}>
                <span>{p.text}</span>
              </button>
            ))}
          </div>
          <p className="rs-ex-hint" aria-live="polite">{miss !== null ? 'Not yet. Something else has to happen before this.' : ''}</p>
        </>
      )}
      {finished && <Button variant="primary" size="lg" onClick={() => onDone(orderScore(ex.items.length, wrong))}>See my result<LansaIcon name="chevron" size={18} /></Button>}
    </div>
  );
}

function SpotPractice({ ex, onDone }: { ex: Extract<Exercise, { kind: 'spot' }>; onDone: Done }) {
  const [flagged, setFlagged] = useState<Set<number>>(new Set());
  const [checked, setChecked] = useState(false);
  const toggle = (i: number) => {
    if (checked) return;
    const next = new Set(flagged);
    if (next.has(i)) next.delete(i); else next.add(i);
    setFlagged(next);
  };
  const mistakes = ex.statements.filter((s) => s.wrong).length;

  return (
    <div className="rs-ex">
      <div className="rs-ex-top"><span>{flagged.size} flagged</span><span>{mistakes} mistakes to find</span></div>
      <p className="rs-ex-prompt">{ex.scene}</p>
      <div className="rs-options" role="group" aria-label="Statements">
        {ex.statements.map((s, i) => {
          const on = flagged.has(i);
          const state = !checked ? (on ? 'picked' : undefined) : s.wrong === on ? (s.wrong ? 'best' : 'idle') : 'poor';
          return (
            <button key={s.text} type="button" className="rs-option rs-option-spot" aria-pressed={on} data-state={state} disabled={checked} onClick={() => toggle(i)}>
              <span className="rs-option-key" aria-hidden>{checked && s.wrong && on ? <LansaIcon name="check" size={14} strokeWidth={3} /> : on ? <LansaIcon name="close" size={14} strokeWidth={3} /> : null}</span>
              <span>{s.text}{checked && <em>{s.wrong ? 'Mistake. ' : ''}{s.why}</em>}</span>
            </button>
          );
        })}
      </div>
      {checked
        ? <Button variant="primary" size="lg" onClick={() => onDone(spotScore(ex.statements, flagged))}>See my result<LansaIcon name="chevron" size={18} /></Button>
        : <Button variant="primary" size="lg" disabled={flagged.size === 0} onClick={() => setChecked(true)}>Check my answer</Button>}
    </div>
  );
}

interface ResourcePracticeProps {
  exercise: Exercise;
  /** Saved best result, if any. */
  best?: { best_score: number; total: number; passed: boolean } | null;
  onFinish: (score: number, total: number) => void;
  saveState: 'idle' | 'saving' | 'saved' | 'error';
  onBackToGuide: () => void;
  next?: { title: string; onOpen: () => void } | null;
}

export function ResourcePractice({ exercise, best, onFinish, saveState, onBackToGuide, next }: ResourcePracticeProps) {
  const [stage, setStage] = useState<'intro' | 'run' | 'result'>('intro');
  const [score, setScore] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const total = exerciseTotal(exercise);
  const done: Done = (s) => { setScore(s); setStage('result'); onFinish(s, total); };
  const start = () => { setAttempt((a) => a + 1); setStage('run'); };

  if (stage === 'intro') {
    return (
      <div className="rs-ex rs-ex-intro">
        <span className="rs-ex-badge"><LansaIcon name="practice" size={26} /></span>
        <h2 className="rs-ex-title">{exercise.title}</h2>
        <p className="rs-ex-lead">{exercise.intro}</p>
        <ul className="rs-ex-meta">
          <li><LansaIcon name="timer" size={18} />About {exercise.minutes} minutes</li>
          <li><LansaIcon name="check" size={18} />80% or more completes this resource</li>
          {best && <li><LansaIcon name="certified" size={18} />Your best so far: {best.best_score} of {best.total}</li>}
        </ul>
        <Button variant="primary" size="lg" onClick={start}>{best ? 'Practise again' : 'Start practice'}<LansaIcon name="chevron" size={18} /></Button>
      </div>
    );
  }

  if (stage === 'result') {
    const pass = isPass(score, total);
    const pct = Math.round((score / total) * 100);
    return (
      <div className="rs-ex rs-ex-result" data-pass={pass}>
        <div className="rs-ring" style={{ ['--rs-pct' as string]: pct }} role="img" aria-label={`${score} of ${total} points`}>
          <span>{score}<small>/{total}</small></span>
        </div>
        <h2 className="rs-ex-title">{pass ? 'Completed. Nicely done.' : 'Almost there. Keep going.'}</h2>
        <p className="rs-ex-lead">
          {pass ? 'This resource now counts as completed on your Resources page.' : `You need ${Math.ceil(total * 0.8)} of ${total} points. Look through the guide once more and try again.`}
        </p>
        <p className="rs-ex-hint" aria-live="polite">
          {saveState === 'saving' && 'Saving your result...'}
          {saveState === 'saved' && 'Your result is saved.'}
          {saveState === 'error' && 'We could not save this result. Check your connection and try the practice again.'}
        </p>
        <div className="rs-ex-actions">
          {pass && next
            ? <Button variant="primary" size="lg" onClick={next.onOpen}>Next: {next.title}<LansaIcon name="chevron" size={18} /></Button>
            : <Button variant="primary" size="lg" onClick={start}>Try again</Button>}
          {pass && <Button variant="pill-white" size="lg" onClick={start}>Practise again</Button>}
          <Button variant="pill-white" size="lg" onClick={onBackToGuide}>Back to the guide</Button>
        </div>
      </div>
    );
  }

  if (exercise.kind === 'choice') return <ChoicePractice key={attempt} ex={exercise} onDone={done} />;
  if (exercise.kind === 'order') return <OrderPractice key={attempt} ex={exercise} onDone={done} />;
  return <SpotPractice key={attempt} ex={exercise} onDone={done} />;
}
