import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import QRCode from 'qrcode';
import { CheckCircle2, ChevronRight, Loader2, LogOut, Mail, RotateCw, ScanLine, Sparkles, Users } from 'lucide-react';
import { useUnifiedAuth } from '@/contexts/UnifiedAuthProvider';
import { eventAppAction } from '@/lib/events/eventAppAction';
import { Button } from '@/components/ui/button';
import { roleText } from '@/lib/events/eventModel';
import { AddToCalendar, EventDetails } from '@/components/events/EventDetails';
import { enterLansaFromEvent, forgetEventReturn, rememberEvent } from '@/lib/events/eventReturn';
import { EventShell } from '@/components/events/EventShell';
import { EventJourneyCard } from '@/components/events/journey/EventJourney';
import { EventUnavailable, useSession } from './EventCampaign';
import { fetchCampaignBySlug, fetchHostName, fetchMyCard, fetchMyRegistration, sendPassEmail } from '@/lib/events/eventService';
import { PasswordInput } from '@/components/ui/password-input';
import { supabase } from '@/integrations/supabase/client';

/** Isolated event hub: admission pass, then the connection card, scanner and connections. Never redirects to the dashboard. */
export default function EventPass() {
  const { slug = '' } = useParams();
  const session = useSession();
  const qc = useQueryClient();
  const user = session?.user;
  const auth = useUnifiedAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const { data: ev, isLoading } = useQuery({ queryKey: ['event', slug], queryFn: () => fetchCampaignBySlug(slug) });
  const { data: host } = useQuery({ queryKey: ['event-host', slug], queryFn: () => fetchHostName(slug), enabled: !!ev?.is_published });
  const regKey = ['event-reg', ev?.id, user?.id];
  const { data: reg, isLoading: regLoading } = useQuery({
    queryKey: regKey, queryFn: () => fetchMyRegistration(ev!.id, user!.id), enabled: !!ev && !!user,
    refetchInterval: (q) => (['pending', 'sending'].includes((q.state.data as any)?.email_status) ? 3000 : false),
  });
  const { data: card } = useQuery({ queryKey: ['event-card', user?.id, reg?.id], queryFn: () => fetchMyCard(reg!.id), enabled: !!reg });
  // No pass yet: setup started from here should end back on this event. With a pass, setup ends in LANSA.
  useEffect(() => { if (reg) forgetEventReturn(); else if (!regLoading) rememberEvent(slug); }, [slug, reg?.id, regLoading]); // eslint-disable-line react-hooks/exhaustive-deps
  const appAction = eventAppAction({ ...auth, rsvpRole: reg?.guest_role });
  const [qr, setQr] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  useEffect(() => {
    if (!reg) return;
    // Generated in the browser; the code never goes to a third-party QR service.
    QRCode.toDataURL(reg.pass_code, { width: 480, margin: 4, errorCorrectionLevel: 'M', color: { dark: '#191f71', light: '#ffffff' } }).then(setQr);
  }, [reg?.pass_code]); // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading || session === undefined) return <EventShell title="" visual="plain" compact><div className="ev-card ev-center"><Loader2 className="h-6 w-6 animate-spin" /></div></EventShell>;
  if (!ev || !ev.is_published) return <EventUnavailable slug={slug} />;

  const shell = (child: React.ReactNode) => <EventShell title={ev.title} host={host} visual={ev.visual_key} accent={ev.accent} cover={ev.cover_url} brand={ev.brand_color} mark={ev.host_mark} compact className="ev-pass-page">{child}</EventShell>;
  if (!user) return shell(<PassSignIn slug={slug} />);
  if (regLoading) return shell(<div className="ev-card ev-center"><Loader2 className="h-6 w-6 animate-spin" /></div>);
  if (!reg) return shell(<div className="ev-card"><h2 className="ev-step-title">No pass yet</h2><p className="ev-lead">This account isn't registered for {ev.title} yet.</p><Link className="ev-next" to={`/e/${slug}`}>Register</Link></div>);

  const retry = async () => { setRetrying(true); await sendPassEmail(reg.id); setRetrying(false); qc.invalidateQueries({ queryKey: regKey }); };
  const stale = reg.email_status === 'sending' && reg.email_claimed_at && Date.now() - new Date(reg.email_claimed_at).getTime() > 120_000;
  const finalFail = reg.email_status === 'failed' && !reg.email_next_attempt_at;
  const status = reg.email_status;
  const signOut = async () => {
    setSigningOut(true); setSignOutError(null);
    try {
      const { error } = await auth.signOut();
      if (error) setSignOutError('Could not sign out. Please try again.');
    } catch { setSignOutError('Could not sign out. Please try again.'); }
    finally { setSigningOut(false); }
  };

  return shell(
    <>
      <nav className="ev-pass-account" aria-label="LANSA account">
        {!auth.loading && auth.user?.id === user.id && <Button asChild variant="outline" className="ev-pass-app"><Link to={appAction.to} state={{ eventAppEntry: true }} onClick={enterLansaFromEvent} className="flex min-h-11 min-w-0 items-center gap-2"><span className="ev-pass-app-label">{appAction.label}</span><ChevronRight className="h-4 w-4 shrink-0" /></Link></Button>}
        <Button type="button" variant="ghost" className="ev-pass-signout" onClick={signOut} disabled={signingOut}>
          {signingOut ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />} Sign out
        </Button>
      </nav>
      {signOutError && <p className="ev-error" role="alert">{signOutError}</p>}
      <section className="ev-pass" aria-label="Your pass">
        <div className="ev-pass-top">
          <span className="ev-pass-tag">{reg.checked_in_at ? 'Checked in' : 'Admission pass'}</span>
          <strong className="ev-pass-name">{reg.first_name} {reg.last_name}</strong>
          <span className="ev-pass-role">{reg.guest_role === 'company' && reg.organization_name ? reg.organization_name : roleText(reg.guest_role, ev.role_style).label}</span>
        </div>
        <div className="ev-pass-qr">{qr ? <img src={qr} alt={`QR code for pass ${reg.pass_code}`} /> : <Loader2 className="h-6 w-6 animate-spin" />}</div>
        <p className="ev-pass-code" aria-label="Pass code">{reg.pass_code}</p>
        {reg.checked_in_at && <p className="ev-pass-in"><CheckCircle2 className="h-4 w-4" /> Welcome in</p>}
      </section>
      <div className="ev-mail" role="status">
        <Mail className="h-4 w-4 shrink-0" />
        {status === 'sent' && <span>We emailed this pass to {user.email}.</span>}
        {(status === 'pending' || (status === 'sending' && !stale)) && <span>Sending your pass to {user.email}…</span>}
        {stale && <><span>Your pass email is taking longer than usual.</span><button type="button" className="ev-link" onClick={retry} disabled={retrying}>{retrying ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCw className="h-4 w-4" />} Send it now</button></>}
        {status === 'failed' && <><span>{finalFail ? "We couldn't deliver the email after several tries. Your pass here works at the door, or try again." : "We couldn't email your pass yet. We'll keep trying automatically, and it is safe here."}</span><button type="button" className="ev-link" onClick={retry} disabled={retrying}>{retrying ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCw className="h-4 w-4" />} Try again</button></>}
      </div>
      <Link to={`/e/${slug}/card`} className="ev-cta">
        <span className="ev-cta-icon"><Sparkles className="h-5 w-5" /></span>
        <span className="min-w-0 flex-1"><strong>{card?.is_shared ? 'My connection card' : 'Make my connection card'}</strong>
          <span>{card?.is_shared ? 'Show it so people can save your contact.' : 'A card people can scan to save your contact and connect.'}</span></span>
        <ChevronRight className="h-5 w-5 shrink-0" />
      </Link>
      <div className="ev-tiles">
        <Link to={`/e/${slug}/scan`} className="ev-tile"><ScanLine className="h-5 w-5" /><span>Scan a card</span></Link>
        <Link to={`/connections?event=${slug}`} className="ev-tile"><Users className="h-5 w-5" /><span>My connections</span></Link>
      </div>
      {!auth.loading && auth.user?.id === user.id && <EventJourneyCard />}
      <article className="ev-card ev-event-card">
        <p className="ev-host-dark">{host ? `Hosted by ${host}` : 'Event'}</p>
        <h2 className="ev-step-title">{ev.title}</h2>
        <EventDetails ev={ev} />
        <AddToCalendar ev={ev} />
        <p className="ev-hint">Show the admission QR above at the door. Your contact card is separate and cannot be used to enter.</p>
      </article>
    </>
  );
}

/** Returning pass-holder: sign in inline and come straight back to this pass (no re-entering the RSVP). */
function PassSignIn({ slug }: { slug: string }) {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErr('Enter the email you registered with.');
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: pw });
    setBusy(false); setPw('');
    if (error) setErr(/confirm/i.test(error.message) ? 'Please confirm your email first. Check your inbox for the link.' : 'That email and password do not match.');
  };
  return (
    <form className="ev-card" onSubmit={submit} noValidate>
      <h2 className="ev-step-title">Open your pass</h2>
      <p className="ev-lead">Sign in with the email you registered with. You will come right back here.</p>
      <label className="ev-field"><span>Email</span><input type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="ev-field"><span>Password</span><PasswordInput className="ev-pw" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
      <Link className="ev-link" to="/forgot-password">Forgot your password?</Link>
      {err && <p className="ev-error" role="alert">{err}</p>}
      <div className="ev-actions"><button type="submit" className="ev-next" disabled={busy}>{busy ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Open my pass'}</button></div>
      <p className="ev-hint">Not registered yet? <Link className="ev-link" to={`/e/${slug}`}>RSVP here</Link></p>
    </form>
  );
}
