import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, Building2, GraduationCap, Loader2, Mail } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { EventShell } from '@/components/events/EventShell';
import { EventQuestionField } from '@/components/events/EventQuestionField';
import { fetchCampaignBySlug, fetchHostName, fetchMyRegistration, registerForEvent, sendPassEmail } from '@/lib/events/eventService';
import { cleanAnswers, draftKey, guestSteps, questionsFor, sanitizeDraft, validateAnswers, type EventDraft, type GuestRole } from '@/lib/events/eventModel';

export function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);
  return session;
}

export function EventUnavailable({ slug }: { slug: string }) {
  return (
    <EventShell title="This event isn't open" visual="plain" compact>
      <div className="ev-card">
        <p className="ev-lead">There is no open event at <strong>/e/{slug}</strong> right now. It may have ended, not started yet, or the link may be mistyped. Please check with the host.</p>
      </div>
    </EventShell>
  );
}

const loadDraft = (slug: string): EventDraft => {
  try { const d = sanitizeDraft(JSON.parse(localStorage.getItem(draftKey(slug)) || 'null'), slug); if (d) return d; } catch { /* ignore */ }
  return { slug, first: '', last: '', role: null, org: '', answers: {}, step: 'name' };
};

export default function EventCampaign() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const session = useSession();
  const { data: ev, isLoading, isError } = useQuery({ queryKey: ['event', slug], queryFn: () => fetchCampaignBySlug(slug) });
  const { data: host } = useQuery({ queryKey: ['event-host', slug], queryFn: () => fetchHostName(slug), enabled: !!ev?.is_published });

  const [draft, setDraft] = useState<EventDraft>(() => loadDraft(slug));
  const [dir, setDir] = useState<1 | -1>(1);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [waitingEmail, setWaitingEmail] = useState<string | null>(null);
  const finishing = useRef(false);

  const user = session?.user ?? null;
  const confirmed = !!user?.email_confirmed_at;
  const questions = ev && draft.role ? questionsFor(ev, draft.role) : [];
  const steps = useMemo(() => guestSteps(draft.role, questions.length, confirmed), [draft.role, questions.length, confirmed]);
  const step = steps.includes(draft.step) ? draft.step : steps[Math.min(steps.length - 1, Math.max(0, steps.indexOf('account')))] || 'name';
  const idx = steps.indexOf(step);

  useEffect(() => { localStorage.setItem(draftKey(slug), JSON.stringify(draft)); }, [draft, slug]);
  const patch = (p: Partial<EventDraft>) => setDraft((d) => ({ ...d, ...p }));

  // Returning after email confirmation (maybe on another device): adopt the draft saved with the account.
  useEffect(() => {
    const meta = user?.user_metadata?.event_draft;
    if (meta && meta.slug === slug && !draft.first) { const d = sanitizeDraft(meta, slug); if (d) setDraft({ ...d, ready: true }); }
  }, [user, slug]); // eslint-disable-line react-hooks/exhaustive-deps

  const finish = async (d: EventDraft) => {
    if (!ev || !d.role || finishing.current) return;
    finishing.current = true; setBusy(true); setError(null);
    try {
      const qs = questionsFor(ev, d.role);
      const res = await registerForEvent({ slug, role: d.role, first: d.first.trim(), last: d.last.trim(), org: d.org.trim(), answers: cleanAnswers(qs, d.answers) });
      localStorage.removeItem(draftKey(slug));
      if (user?.user_metadata?.event_draft) supabase.auth.updateUser({ data: { event_draft: null } }).catch(() => {});
      sendPassEmail(res.registration_id).catch(() => {});
      navigate(`/e/${slug}/pass`, { replace: true });
    } catch (e: any) {
      setError(e.message?.includes('confirmed') ? 'Please confirm your email first, then come back to this page.' : e.message || 'Could not save your registration.');
      finishing.current = false; setBusy(false);
    }
  };

  // Signed-in & confirmed: finish when the draft is ready; already registered with no draft → pass.
  useEffect(() => {
    if (!ev || !user || !confirmed || finishing.current) return;
    if (draft.ready && draft.role && draft.first && draft.last) { finish(draft); return; }
    if (!draft.first) fetchMyRegistration(ev.id, user.id).then((r) => { if (r) navigate(`/e/${slug}/pass`, { replace: true }); }).catch(() => {});
  }, [ev, user, confirmed, draft.ready]); // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading || session === undefined) return <EventShell title="" visual="plain" compact><div className="ev-card ev-center"><Loader2 className="h-6 w-6 animate-spin" /></div></EventShell>;
  if (isError || !ev || !ev.is_published) return <EventUnavailable slug={slug} />;

  if (ev.registration_open === false && !draft.ready) return (
    <EventShell title={ev.title} host={host} visual={ev.visual_key} accent={ev.accent} cover={ev.cover_url} compact>
      <div className="ev-card"><h2 className="ev-step-title">Registration is closed</h2>
        <p className="ev-lead">The host is not taking new RSVPs for this event right now.</p>
        <Link className="ev-next" to={`/e/${slug}/pass`}>Already registered? Open my pass</Link></div>
    </EventShell>
  );

  const go = (to: number) => { setError(null); setDir(to > idx ? 1 : -1); patch({ step: steps[to] }); };
  const next = () => {
    setError(null);
    if (step === 'name' && (!draft.first.trim() || !draft.last.trim())) return setError('Please enter your first and last name.');
    if (step === 'role' && !draft.role) return setError('Choose one to continue.');
    if (step === 'questions') { const err = validateAnswers(questions, draft.answers); if (err) return setError(err); }
    if (idx === steps.length - 1) { const d = { ...draft, ready: true }; setDraft(d); if (confirmed) finish(d); return; }
    go(idx + 1);
  };

  const submitAccount = async () => {
    setError(null);
    const em = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(em)) return setError('Enter a valid email address.');
    if (mode === 'signup' && pw.length < 8) return setError('Use at least 8 characters for your password.');
    if (mode === 'signup' && pw !== pw2) return setError('The passwords do not match.');
    setBusy(true);
    const ready = { ...draft, ready: true };
    setDraft(ready);
    if (mode === 'signin') {
      const { error: err } = await supabase.auth.signInWithPassword({ email: em, password: pw });
      setBusy(false);
      if (err) return setError(/confirm/i.test(err.message) ? 'Please confirm your email first. Check your inbox for the link.' : 'That email and password do not match.');
      return; // the effect above finishes registration once the session arrives
    }
    const { slug: s, first, last, role, org, answers } = ready;
    const { data, error: err } = await supabase.auth.signUp({
      email: em, password: pw,
      options: {
        emailRedirectTo: `${window.location.origin}/e/${slug}`,
        data: { first_name: first.trim(), last_name: last.trim(), full_name: `${first.trim()} ${last.trim()}`, signup_source: `event:${slug}`, event_draft: { slug: s, first, last, role, org, answers, step: 'account', ready: true } },
      },
    });
    setBusy(false); setPw(''); setPw2('');
    if (err) return setError(err.message);
    if (data.user && data.user.identities?.length === 0) { setMode('signin'); return setError('You already have a LANSA account with this email. Sign in instead, your answers are kept.'); }
    if (!data.session) setWaitingEmail(em);
  };

  const off = reduce ? 0 : 120 * dir;
  const isLast = idx === steps.length - 1;

  return (
    <EventShell title={ev.title} host={host} welcome={ev.welcome} visual={ev.visual_key} accent={ev.accent} cover={ev.cover_url}>
      {waitingEmail ? (
        <div className="ev-card">
          <div className="ev-icon"><Mail className="h-6 w-6" /></div>
          <h2 className="ev-step-title">Check your email</h2>
          <p className="ev-lead">We sent a confirmation link to <strong>{waitingEmail}</strong>. Open it on any device and your pass is created right away. Your answers are saved.</p>
          <button type="button" className="ev-link" onClick={() => supabase.auth.resend({ type: 'signup', email: waitingEmail, options: { emailRedirectTo: `${window.location.origin}/e/${slug}` } })}>Send the link again</button>
        </div>
      ) : busy && confirmed ? (
        <div className="ev-card ev-center"><Loader2 className="h-6 w-6 animate-spin" /><p className="ev-lead">Creating your pass…</p></div>
      ) : (
        <>
          <div className="ev-progress" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={idx + 1} aria-label={`Step ${idx + 1} of ${steps.length}`}>
            {steps.map((s, i) => <span key={s} className={i <= idx ? 'is-on' : ''} />)}
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.form key={step} className="ev-card" noValidate
              initial={{ opacity: 0, x: off }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -off }}
              transition={reduce ? { duration: 0.01 } : { type: 'spring', stiffness: 380, damping: 36, mass: 0.8 }}
              onSubmit={(e) => { e.preventDefault(); step === 'account' ? submitAccount() : next(); }}>
              {step === 'name' && (<>
                <h2 className="ev-step-title">What's your name?</h2>
                <div className="ev-row">
                  <label className="ev-field"><span>First name</span><input autoFocus autoComplete="given-name" value={draft.first} maxLength={60} onChange={(e) => patch({ first: e.target.value })} /></label>
                  <label className="ev-field"><span>Last name</span><input autoComplete="family-name" value={draft.last} maxLength={60} onChange={(e) => patch({ last: e.target.value })} /></label>
                </div>
              </>)}
              {step === 'role' && (<>
                <h2 className="ev-step-title">How are you joining?</h2>
                <div className="ev-choices" role="radiogroup">
                  {([['student', "I'm a student", GraduationCap], ['company', 'I represent a company', Building2]] as const).map(([v, l, Icon]) => (
                    <button key={v} type="button" role="radio" aria-checked={draft.role === v} className={`ev-choice${draft.role === v ? ' is-on' : ''}`}
                      onClick={() => patch({ role: v as GuestRole, answers: draft.role === v ? draft.answers : {} })}>
                      <Icon className="h-5 w-5" /><span>{l}</span>
                    </button>
                  ))}
                </div>
              </>)}
              {step === 'org' && (<>
                <h2 className="ev-step-title">Which company?</h2>
                <label className="ev-field"><span>Company or organization name (optional)</span><input autoFocus autoComplete="organization" maxLength={120} value={draft.org} onChange={(e) => patch({ org: e.target.value })} /></label>
                <p className="ev-hint">This only shows on your pass for the host. It does not create or link a company account.</p>
              </>)}
              {step === 'questions' && (<>
                <h2 className="ev-step-title">A few quick questions</h2>
                {questions.map((q) => <EventQuestionField key={q.id} q={q} value={draft.answers[q.id]} onChange={(v) => patch({ answers: { ...draft.answers, [q.id]: v } })} />)}
              </>)}
              {step === 'account' && (<>
                <h2 className="ev-step-title">Where should we send your pass?</h2>
                <p className="ev-lead">{mode === 'signup' ? 'This creates a free LANSA account so your pass stays safe and you can open it again. We will email you a link to confirm.' : 'Sign in with your LANSA account. Your answers are kept.'}</p>
                <label className="ev-field"><span>Email</span><input type="email" autoFocus autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
                <label className="ev-field"><span>Password</span><input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={pw} onChange={(e) => setPw(e.target.value)} /></label>
                {mode === 'signup' && <label className="ev-field"><span>Confirm password</span><input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></label>}
                <button type="button" className="ev-link" onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setError(null); }}>
                  {mode === 'signup' ? 'Already on LANSA? Sign in' : 'New here? Create an account'}
                </button>
              </>)}
              {error && <p className="ev-error" role="alert">{error}</p>}
              <div className="ev-actions">
                {idx > 0 && <button type="button" className="ev-back" onClick={() => go(idx - 1)} aria-label="Back" disabled={busy}><ArrowLeft className="h-5 w-5" /></button>}
                <button type="submit" className="ev-next" disabled={busy}>
                  {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : step === 'account' ? (mode === 'signup' ? 'Create account & get pass' : 'Sign in & get pass') : isLast ? 'Get my pass' : 'Continue'}
                </button>
              </div>
            </motion.form>
          </AnimatePresence>
        </>
      )}
    </EventShell>
  );
}
