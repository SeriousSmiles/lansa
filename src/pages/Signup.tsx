import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Briefcase, Building2, MailCheck } from "lucide-react";
import { SEOHead } from "@/components/SEOHead";
import { supabase } from "@/integrations/supabase/client";
import { PasswordInput } from "@/components/ui/password-input";
import { PasswordStrengthIndicator } from "@/components/auth/PasswordStrengthIndicator";
import { usePasswordValidation } from "@/hooks/usePasswordValidation";
import { CarouselFrame, Field } from "@/components/onboarding/carousel/CarouselFrame";
import { MiniProfileCard, MiniCompanyCard } from "@/components/onboarding/carousel/Previews";
import { readSignupIntent, rememberSignupIntent } from "@/components/onboarding/carousel/onboardingDraftService";
import { mapSignupIntent, type SignupIntent } from "@/components/onboarding/carousel/onboardingFlowModel";
import { useAuth } from "@/contexts/UnifiedAuthProvider";

type Stage = 'role' | 'name' | 'email' | 'password' | 'verify';
const ORDER: Stage[] = ['role', 'name', 'email', 'password', 'verify'];

export default function SignupPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user, signUp } = useAuth();
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const { validation, passwordsMatch } = usePasswordValidation(pw, pw2);
  const [intent, setIntent] = useState<SignupIntent | null>(() => mapSignupIntent(params.get('role')) || readSignupIntent());
  const [stage, setStage] = useState<Stage>('role');
  const [dir, setDir] = useState<1 | -1>(1);
  const [email, setEmail] = useState('');
  const [resendState, setResendState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [resendMsg, setResendMsg] = useState<string | null>(null);

  // Already signed in (or auto-confirmed): continue into setup.
  useEffect(() => { if (user) navigate('/onboarding', { replace: true }); }, [user, navigate]);

  const resend = async () => {
    if (!email || resendState === 'sending') return;
    setResendState('sending'); setResendMsg(null);
    const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${window.location.origin}/onboarding` } });
    if (error) { setResendState('error'); setResendMsg(error.message || 'We couldn’t resend the email. Try again in a minute.'); }
    else { setResendState('sent'); setResendMsg('Sent. It can take a minute to arrive; check spam too.'); }
  };

  const seo = <SEOHead title="Create a Free Account | Lansa Curaçao" description="Sign up free to build your CV, get certified and apply to jobs in Curaçao. Employers can join to hire verified local talent." canonical="https://lansa.online/signup" />;

  const go = (to: Stage) => { setDir(ORDER.indexOf(to) > ORDER.indexOf(stage) ? 1 : -1); setTouched(false); setFormError(null); setStage(to); };
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const fullName = `${first.trim()} ${last.trim()}`.trim();

  const submit = async () => {
    if (!validation.isValid || !passwordsMatch || busy) { setTouched(true); return; }
    setBusy(true); setFormError(null);
    if (intent) rememberSignupIntent(intent);
    try {
      const { error, data } = await signUp(email.trim(), pw, { first_name: first.trim(), last_name: last.trim(), full_name: fullName, ...(intent ? { signup_intent: intent } : {}) });
      if (error) { setFormError(error.message || "We couldn't create your account. Try again."); return; }
      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) { setFormError('An account with this email may already exist. Sign in instead, or reset your password.'); return; }
      if (data?.session) navigate('/onboarding', { replace: true }); else go('verify');
    } catch (e: any) { setFormError(e?.message || 'Something went wrong. Try again.'); }
    finally { setBusy(false); }
  };

  const google = async () => {
    sessionStorage.setItem('lansa.oauth.next', '/onboarding');
    if (intent) rememberSignupIntent(intent);
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/auth/callback` } });
    if (error) setFormError(error.message || 'Google sign-up did not start. Try again.');
  };

  // The live card mirrors what the person types, on every step.
  const preview = intent === 'employer'
    ? <MiniCompanyCard name="Your company" industry="Hospitality" location="Willemstad, Curaçao" status={fullName ? `Admin: ${fullName}` : 'Browse certified candidates'} />
    : <MiniProfileCard name={fullName} title="" skills={['Customer service', 'English']} visibility="You choose who sees it" />;

  const total = 4;
  const signIn = <button type="button" className="ob-alt" onClick={() => navigate('/login')} data-testid="toggle-auth-mode">Already have an account? Sign in</button>;
  const common = { direction: dir, aside: preview, busy } as const;

  let frame;
  if (stage === 'verify') {
    frame = <CarouselFrame {...common} stepKey="verify" progress={{ index: 4, total }} title="Check your email"
      lead={`We sent a confirmation link to ${email}. Open it on any device to continue; if it opens somewhere else, just sign in there and you’ll pick up where you left off.`}
      onBack={() => go('password')} error={resendState === 'error' ? resendMsg : null}>
      <div className="ob-verify"><MailCheck className="h-10 w-10" aria-hidden /></div>
      <button type="button" className="ob-alt" onClick={resend} disabled={resendState === 'sending'}>{resendState === 'sending' ? 'Sending…' : 'Resend the email'}</button>
      {resendState === 'sent' && <p className="ob-hint" role="status">{resendMsg}</p>}
      <button type="button" className="ob-alt" onClick={() => navigate('/login')}>I’ve confirmed, sign in</button>
    </CarouselFrame>;
  } else if (stage === 'name') {
    const err = touched && (!first.trim() || !last.trim());
    frame = <CarouselFrame {...common} stepKey="name" progress={{ index: 2, total }} eyebrow="About you" title="What’s your name?"
      lead={intent === 'employer' ? 'Your team will see this name.' : 'This is how employers will see you on your card.'}
      onBack={() => go('role')} swipeable onNext={() => (first.trim() && last.trim() ? go('email') : setTouched(true))}>
      <form className="ob-row2" onSubmit={(e) => { e.preventDefault(); if (first.trim() && last.trim()) go('email'); else setTouched(true); }}>
        <Field id="su-first" label="First name" error={err && !first.trim() ? 'Add your first name' : undefined}><input id="su-first" className="ob-input" autoComplete="given-name" autoFocus value={first} onChange={(e) => setFirst(e.target.value)} /></Field>
        <Field id="su-last" label="Last name" error={err && !last.trim() ? 'Add your last name' : undefined}><input id="su-last" className="ob-input" autoComplete="family-name" value={last} onChange={(e) => setLast(e.target.value)} /></Field>
        <button type="submit" hidden />
      </form>
    </CarouselFrame>;
  } else if (stage === 'email') {
    frame = <CarouselFrame {...common} stepKey="email" progress={{ index: 3, total }} eyebrow="Your account" title="Your email"
      lead={intent === 'employer' ? 'Use your work email so your team can find you.' : 'Use an email you check. Employers never see it.'}
      onBack={() => go('name')} swipeable error={formError} onNext={() => (emailOk ? go('password') : setTouched(true))}>
      <form onSubmit={(e) => { e.preventDefault(); if (emailOk) go('password'); else setTouched(true); }}>
        <Field id="su-email" label="Email" error={touched && !emailOk ? 'Enter a valid email address' : undefined}><input id="su-email" type="email" inputMode="email" className="ob-input" autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <button type="submit" hidden />
      </form>
      <div className="ob-or"><span>or</span></div>
      <button type="button" className="ob-alt ob-google" onClick={google}>Continue with Google</button>
      {signIn}
    </CarouselFrame>;
  } else if (stage === 'password') {
    frame = <CarouselFrame {...common} stepKey="password" progress={{ index: 4, total }} eyebrow="Almost there" title="Create a password"
      lead="Pick something only you know." onBack={() => go('email')} error={formError}
      nextLabel={busy ? 'Creating account…' : 'Create account'} nextDisabled={!validation.isValid || !passwordsMatch} onNext={submit}>
      <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <Field id="su-pw" label="Password"><PasswordInput id="su-pw" className="ob-input" autoComplete="new-password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Password" /></Field>
        {pw.length > 0 && <div className="mt-2 mb-3"><PasswordStrengthIndicator validation={validation} /></div>}
        <Field id="su-pw2" label="Confirm password" error={pw2.length > 0 && !passwordsMatch ? 'Passwords do not match' : undefined}><PasswordInput id="su-pw2" className="ob-input" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} placeholder="Repeat password" /></Field>
        <button type="submit" hidden />
      </form>
    </CarouselFrame>;
  } else {
    frame = <CarouselFrame {...common} stepKey="role" progress={{ index: 1, total }} eyebrow="Join LANSA, free"
      title="How will you use LANSA?" lead="You can still change this during setup."
      nextDisabled={!intent} onNext={() => { if (intent) { rememberSignupIntent(intent); go('name'); } }}>
      <div className="ob-choices" role="radiogroup" aria-label="How will you use LANSA">
        {([
          { v: 'job_seeker', label: 'Find work', detail: 'A professional card that verified employers can discover', icon: <Briefcase className="h-5 w-5" /> },
          { v: 'employer', label: 'Hire talent', detail: 'Meet certified local candidates and post jobs', icon: <Building2 className="h-5 w-5" /> },
        ] as const).map((o) => (
          <button key={o.v} type="button" role="radio" aria-checked={intent === o.v} className={`ob-choice${intent === o.v ? ' is-on' : ''}`} onClick={() => setIntent(o.v)}>
            <span className="ob-choice-icon">{o.icon}</span>
            <span className="ob-choice-text"><strong>{o.label}</strong><small>{o.detail}</small></span>
            <span className="ob-radio" aria-hidden />
          </button>
        ))}
      </div>
      {signIn}
    </CarouselFrame>;
  }

  return <>{seo}{frame}</>;
}
