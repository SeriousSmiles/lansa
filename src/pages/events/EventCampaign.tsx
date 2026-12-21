import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, Building2, GraduationCap, Loader2, Mail } from 'lucide-react';
import { PasswordInput } from '@/components/ui/password-input';
import { PasswordStrengthIndicator } from '@/components/auth/PasswordStrengthIndicator';
import { usePasswordValidation } from '@/hooks/usePasswordValidation';
import { EventHeadFacts, EventProgram } from '@/components/events/EventDetails';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { EventShell } from '@/components/events/EventShell';
import { EventQuestionField } from '@/components/events/EventQuestionField';
import { claimRsvpDraft, discardRsvpDraft, fetchCampaignBySlug, fetchHostName, fetchMyRegistration, registerForEvent, saveRsvpDraft, sendPassEmail } from '@/lib/events/eventService';
import { forgetEventReturn, rememberEvent } from '@/lib/events/eventReturn';
import { cleanAnswers, draftKey, orgStepText, roleText, draftUsableBy, guestSteps, questionsFor, sanitizeDraft, validateAnswers, type EventDraft, type GuestRole } from '@/lib/events/eventModel';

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

const blank = (slug: string): EventDraft => ({ slug, first: '', last: '', role: null, org: '', answers: {}, step: 'start' });
const readLocal = (slug: string): EventDraft | null => {
  try { return sanitizeDraft(JSON.parse(localStorage.getItem(draftKey(slug)) || 'null'), slug); } catch { return null; }
};
/** Confirmation links land on the production callback; the event intent in metadata brings people back here. */
const confirmRedirect = (slug: string) => `${window.location.origin}/auth/callback?next=${encodeURIComponent(`/e/${slug}`)}`;

export default function EventCampaign() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const session = useSession();
  const { data: ev, isLoading, isError } = useQuery({ queryKey: ['event', slug], queryFn: () => fetchCampaignBySlug(slug) });
  const { data: host } = useQuery({ queryKey: ['event-host', slug], queryFn: () => fetchHostName(slug), enabled: !!ev?.is_published });

  const [draft, setDraft] = useState<EventDraft>(() => readLocal(slug) || blank(slug));
  const [dir, setDir] = useState<1 | -1>(1);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [waitingEmail, setWaitingEmail] = useState<string | null>(null);
  const [resend, setResend] = useState<{ state: 'idle' | 'busy' | 'ok' | 'err'; msg?: string }>({ state: 'idle' });
  const [adopted, setAdopted] = useState(false);
  const finishing = useRef(false);
  const { validation } = usePasswordValidation(pw);

  const user = session?.user ?? null;
  const userEmail = user?.email?.toLowerCase() ?? null;
  const confirmed = !!user?.email_confirmed_at;
  const questions = ev && draft.role ? questionsFor(ev, draft.role) : [];
  const steps = useMemo(() => guestSteps(draft.role, questions.length, confirmed), [draft.role, questions.length, confirmed]);
  const step = steps.includes(draft.step) ? draft.step : steps[Math.min(steps.length - 1, Math.max(0, steps.indexOf('account')))] || 'start';
  const idx = steps.indexOf(step);

  useEffect(() => { localStorage.setItem(draftKey(slug), JSON.stringify(draft)); }, [draft, slug]);
  // Remembered on this device so a regular sign-up or account setup started from here ends back on this event.
  useEffect(() => { if (ev?.is_published) rememberEvent(slug); }, [ev?.is_published, slug]);
  const patch = (p: Partial<EventDraft>) => setDraft((d) => ({ ...d, ...p, owner: d.owner || userEmail || undefined }));

  const clearIntent = () => {
    const m = user?.user_metadata;
    if (m?.event_intent || m?.event_draft) supabase.auth.updateUser({ data: { event_intent: null, event_draft: null } }).catch(() => {});
  };

  // Once signed in, pick whose draft this is: the local one only if it belongs to this account, else the
  // private server draft from this account's own intent, else a fresh draft prefilled from the profile.
  useEffect(() => {
    if (session === undefined || adopted) return;
    if (!user) { setAdopted(true); return; }
    (async () => {
      const local = readLocal(slug);
      if (local && draftUsableBy(local, userEmail)) { setDraft(local); setAdopted(true); return; }
      const intent = user.user_metadata?.event_intent;
      if (confirmed && intent?.slug === slug && typeof intent.draft === 'string') {
        const srv = await claimRsvpDraft(intent.draft);
        const d = srv && sanitizeDraft({ ...srv, slug, step: 'account' }, slug);
        if (d) { setDraft({ ...d, owner: userEmail!, ready: true }); setAdopted(true); return; }
      }
      const legacy = user.user_metadata?.event_draft; // older accounts kept the draft in metadata
      const ld = legacy?.slug === slug ? sanitizeDraft(legacy, slug) : null;
      if (ld) { setDraft({ ...ld, owner: userEmail!, ready: true }); setAdopted(true); return; }
      const m = user.user_metadata || {};
      setDraft({ ...blank(slug), first: String(m.first_name || '').slice(0, 60), last: String(m.last_name || '').slice(0, 60), owner: userEmail! });
      setAdopted(true);
    })();
  }, [session, user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const done = (regId?: string, created = false) => {
    localStorage.removeItem(draftKey(slug));
    const id = user?.user_metadata?.event_intent?.draft;
    if (typeof id === 'string') discardRsvpDraft(id).catch(() => {});
    clearIntent();
    forgetEventReturn(); // booked: account setup later ends in LANSA, not back here
    if (regId) sendPassEmail(regId).catch(() => {}); // fast path; the server outbox also delivers it
    // First RSVP: welcome on the card page (pass one tap away). Returning holders go straight to their pass.
    navigate(created ? `/e/${slug}/card?welcome=1` : `/e/${slug}/pass`, { replace: true });
  };

  const finish = async (d: EventDraft) => {
    if (!ev || !d.role || !user || finishing.current) return;
    finishing.current = true; setBusy(true); setError(null);
    try {
      // Never overwrite an existing registration while resuming.
      const existing = await fetchMyRegistration(ev.id, user.id);
      if (existing) return done();
      const qs = questionsFor(ev, d.role);
      const res = await registerForEvent({ slug, role: d.role, first: d.first.trim(), last: d.last.trim(), org: d.org.trim(), answers: cleanAnswers(qs, d.answers) });
      done(res.registration_id, !!res.created);
    } catch (e: any) {
      setError(e.message?.includes('confirmed') ? 'Please confirm your email first, then come back to this page.' : e.message || 'Could not save your registration.');
      finishing.current = false; setBusy(false);
    }
  };

  // Signed in & confirmed: finish when the draft is ready; already registered → straight to the pass.
  useEffect(() => {
    if (!ev || !user || !confirmed || !adopted || finishing.current) return;
    if (draft.ready && draft.role && draft.first && draft.last) { finish(draft); return; }
    fetchMyRegistration(ev.id, user.id).then((r) => { if (r) { clearIntent(); forgetEventReturn(); navigate(`/e/${slug}/pass`, { replace: true }); } }).catch(() => {});
  }, [ev, user, confirmed, adopted, draft.ready]); // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading || session === undefined || !adopted) return <EventShell title="" visual="plain" compact><div className="ev-card ev-center"><Loader2 className="h-6 w-6 animate-spin" /></div></EventShell>;
  if (isError || !ev || !ev.is_published) return <EventUnavailable slug={slug} />;

  if (ev.registration_open === false && !draft.ready) return (
    <EventShell title={ev.title} host={host} visual={ev.visual_key} accent={ev.accent} cover={ev.cover_url} brand={ev.brand_color} mark={ev.host_mark} compact>
      <div className="ev-card"><h2 className="ev-step-title">Registration is closed</h2>
        <p className="ev-lead">The host is not taking new RSVPs for this event right now.</p>
        <Link className="ev-next" to={`/e/${slug}/pass`}>Already registered? Open my pass</Link></div>
    </EventShell>
  );

  const go = (to: number) => { setError(null); setDir(to > idx ? 1 : -1); patch({ step: steps[to] }); };
  const next = () => {
    setError(null);
    if (step === 'start' && (!draft.first.trim() || !draft.last.trim())) return setError('Please enter your first and last name.');
    if (step === 'start' && !draft.role) return setError('Choose how you are joining.');
    if (step === 'questions') { const err = validateAnswers(questions, draft.answers); if (err) return setError(err); }
    if (idx === steps.length - 1) { const d = { ...draft, ready: true }; setDraft(d); if (confirmed) finish(d); return; }
    go(idx + 1);
  };

  const resendLink = async () => {
    if (!waitingEmail) return;
    setResend({ state: 'busy' });
    const { error: err } = await supabase.auth.resend({ type: 'signup', email: waitingEmail, options: { emailRedirectTo: confirmRedirect(slug) } });
    setResend(err ? { state: 'err', msg: /rate|seconds|limit/i.test(err.message) ? 'Please wait a minute before asking for another link.' : 'We could not send a new link right now.' } : { state: 'ok' });
  };

  const submitAccount = async () => {
    setError(null);
    const em = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(em)) return setError('Enter a valid email address.');
    if (!pw) return setError('Enter a password.');
    if (mode === 'signup' && !validation.isValid) return setError(`Make your password stronger: ${validation.feedback.join(', ').toLowerCase()}.`);
    setBusy(true);
    const ready = { ...draft, ready: true, owner: em };
    setDraft(ready);
    if (mode === 'signin') {
      const { error: err } = await supabase.auth.signInWithPassword({ email: em, password: pw });
      setBusy(false); setPw('');
      if (err) return setError(/confirm/i.test(err.message) ? 'Please confirm your email first. Check your inbox for the link.' : 'That email and password do not match.');
      setAdopted(false); // re-run adoption for this account; the effect then finishes the RSVP
      return;
    }
    const { first, last, role, org, answers } = ready;
    let draftId: string | null = null;
    try { draftId = await saveRsvpDraft(slug, em, { first, last, role, org, answers }); } catch { /* the local draft still resumes on this device */ }
    const { data, error: err } = await supabase.auth.signUp({
      email: em, password: pw,
      options: {
        emailRedirectTo: confirmRedirect(slug),
        // Only a short intent goes in the account; the answers stay in the private server draft.
        data: { first_name: first.trim(), last_name: last.trim(), full_name: `${first.trim()} ${last.trim()}`, signup_source: `event:${slug}`, event_intent: { slug, ...(draftId ? { draft: draftId } : {}) } },
      },
    });
    setBusy(false); setPw('');
    if (err) return setError(/password/i.test(err.message) ? `Password not accepted: ${err.message}` : err.message);
    if (data.user && data.user.identities?.length === 0) { setMode('signin'); return setError('You already have a LANSA account with this email. Sign in instead, your answers are kept.'); }
    if (!data.session) setWaitingEmail(em);
  };

  const off = reduce ? 0 : 120 * dir;
  const isLast = idx === steps.length - 1;
  const onStart = step === 'start';
  /** The marked host-lockup campaign names its RSVP action out loud on the first step. */
  const marked = !!ev.host_mark;

  return (
    <EventShell title={ev.title} host={host} welcome={onStart && !waitingEmail ? ev.welcome : null} facts={<EventHeadFacts ev={ev} />} visual={ev.visual_key} accent={ev.accent} cover={ev.cover_url} brand={ev.brand_color} mark={ev.host_mark} compact={!onStart} after={onStart && !waitingEmail ? <EventProgram ev={ev} /> : null}
      jump={onStart && !waitingEmail ? <button type="button" className="ev-jump" onClick={() => { const el = document.getElementById('ev-first'); el?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); el?.focus({ preventScroll: true }); }}>RSVP</button> : null}>
      {waitingEmail ? (
        <div className="ev-card">
          <div className="ev-icon"><Mail className="h-6 w-6" /></div>
          <h2 className="ev-step-title">Check your email</h2>
          <p className="ev-lead">We sent a confirmation link to <strong>{waitingEmail}</strong>. Open it on this phone or any other device and your pass is created right away. Your answers are saved for 7 days.</p>
          <button type="button" className="ev-link" onClick={resendLink} disabled={resend.state === 'busy'}>{resend.state === 'busy' ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Send the link again</button>
          {resend.state === 'ok' && <p className="ev-hint" role="status">A new link is on its way.</p>}
          {resend.state === 'err' && <p className="ev-error" role="alert">{resend.msg} Already confirmed? Sign in below to get your pass.</p>}
          <div className="ev-actions">
            <button type="button" className="ev-back" aria-label="Use a different email" onClick={() => { setWaitingEmail(null); setResend({ state: 'idle' }); }}><ArrowLeft className="h-5 w-5" /></button>
            <button type="button" className="ev-next" onClick={() => { setWaitingEmail(null); setMode('signin'); setEmail(waitingEmail); setResend({ state: 'idle' }); }}>I confirmed, sign in</button>
          </div>
        </div>
      ) : busy && confirmed ? (
        <div className="ev-card ev-center"><Loader2 className="h-6 w-6 animate-spin" /><p className="ev-lead">Creating your pass…</p></div>
      ) : (
        <>
          {steps.length > 1 && <div className="ev-progress" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={idx + 1} aria-label={`Step ${idx + 1} of ${steps.length}`}>
            {steps.map((s, i) => <span key={s} className={i <= idx ? 'is-on' : ''} />)}
          </div>}
          <AnimatePresence mode="wait" initial={false}>
            <motion.form key={step} className="ev-card" noValidate aria-labelledby={step === 'start' && marked ? 'ev-start-h' : undefined}
              initial={{ opacity: 0, x: off }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -off }}
              transition={reduce ? { duration: 0.01 } : { type: 'spring', stiffness: 380, damping: 36, mass: 0.8 }}
              onSubmit={(e) => { e.preventDefault(); step === 'account' ? submitAccount() : next(); }}>
              {step === 'start' && (<>
                {marked && <h2 className="ev-step-title" id="ev-start-h">Reserve your place</h2>}
                <div className="ev-row">
                  <label className="ev-field"><span>First name</span><input id="ev-first" autoComplete="given-name" value={draft.first} maxLength={60} onChange={(e) => patch({ first: e.target.value })} /></label>
                  <label className="ev-field"><span>Last name</span><input autoComplete="family-name" value={draft.last} maxLength={60} onChange={(e) => patch({ last: e.target.value })} /></label>
                </div>
                <fieldset className="ev-fieldset"><legend className="ev-legend">I'm joining as</legend>
                  <div className="ev-choices is-pair" role="radiogroup" aria-label="I'm joining as">
                    {([['student', GraduationCap], ['company', Building2]] as const).map(([v, Icon]) => { const t = roleText(v, ev.role_style); return (
                      <button key={v} type="button" role="radio" aria-checked={draft.role === v} className={`ev-choice${draft.role === v ? ' is-on' : ''}`}
                        onClick={() => patch({ role: v as GuestRole, answers: draft.role === v ? draft.answers : {} })}>
                        <Icon className="h-5 w-5" /><span className="ev-choice-text"><span>{t.choice}</span>{t.hint && <small>{t.hint}</small>}</span>
                      </button>
                    ); })}
                  </div>
                </fieldset>
              </>)}
              {step === 'org' && (<>
                <h2 className="ev-step-title">{orgStepText(ev.role_style).title}</h2>
                <label className="ev-field"><span>{orgStepText(ev.role_style).field}</span><input autoComplete="organization" maxLength={120} value={draft.org} onChange={(e) => patch({ org: e.target.value })} /></label>
                <p className="ev-hint">{orgStepText(ev.role_style).hint}</p>
              </>)}
              {step === 'questions' && (<>
                <h2 className="ev-step-title">A few quick questions</h2>
                {questions.map((q) => <EventQuestionField key={q.id} q={q} value={draft.answers[q.id]} onChange={(v) => patch({ answers: { ...draft.answers, [q.id]: v } })} />)}
              </>)}
              {step === 'account' && (<>
                <h2 className="ev-step-title">Where should we send your pass?</h2>
                <p className="ev-lead">{mode === 'signup' ? 'We create a free LANSA account with this email so you can open your pass again and save the people you meet. No payment, ever. We email you one link to confirm it.' : 'Sign in with your LANSA account. Your answers are kept.'}</p>
                <label className="ev-field"><span>Email</span><input type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
                <label className="ev-field"><span>{mode === 'signup' ? 'Create a password' : 'Password'}</span>
                  <PasswordInput className="ev-pw" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={pw} onChange={(e) => setPw(e.target.value)} /></label>
                {mode === 'signup' && pw.length > 0 && <PasswordStrengthIndicator validation={validation} />}
                <button type="button" className="ev-link" onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setError(null); }}>
                  {mode === 'signup' ? 'Already on LANSA? Sign in' : 'New here? Create a free account'}
                </button>
                {mode === 'signin' && <Link className="ev-link" to="/forgot-password">Forgot your password?</Link>}
              </>)}
              {error && <p className="ev-error" role="alert">{error}</p>}
              <div className="ev-actions">
                {idx > 0 && <button type="button" className="ev-back" onClick={() => go(idx - 1)} aria-label="Back" disabled={busy}><ArrowLeft className="h-5 w-5" /></button>}
                <button type="submit" className="ev-next" disabled={busy}>
                  {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : step === 'account' ? (mode === 'signup' ? 'Email my pass' : 'Sign in & email my pass') : isLast ? 'Get my pass' : step === 'start' && marked ? 'Continue RSVP' : 'Continue'}
                </button>
              </div>
            </motion.form>
          </AnimatePresence>
        </>
      )}
    </EventShell>
  );
}
