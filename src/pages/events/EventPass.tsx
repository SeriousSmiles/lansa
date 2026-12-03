import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import QRCode from 'qrcode';
import { CheckCircle2, ChevronRight, Loader2, Mail, RotateCw, ScanLine, Sparkles, Users } from 'lucide-react';
import { EventDetails } from '@/components/events/EventDetails';
import { EventShell } from '@/components/events/EventShell';
import { EventUnavailable, useSession } from './EventCampaign';
import { fetchCampaignBySlug, fetchHostName, fetchMyCard, fetchMyRegistration, sendPassEmail } from '@/lib/events/eventService';

/** Isolated event hub: admission pass, then the connection card, scanner and connections. Never redirects to the dashboard. */
export default function EventPass() {
  const { slug = '' } = useParams();
  const session = useSession();
  const qc = useQueryClient();
  const user = session?.user;
  const { data: ev, isLoading } = useQuery({ queryKey: ['event', slug], queryFn: () => fetchCampaignBySlug(slug) });
  const { data: host } = useQuery({ queryKey: ['event-host', slug], queryFn: () => fetchHostName(slug), enabled: !!ev?.is_published });
  const regKey = ['event-reg', ev?.id, user?.id];
  const { data: reg, isLoading: regLoading } = useQuery({
    queryKey: regKey, queryFn: () => fetchMyRegistration(ev!.id, user!.id), enabled: !!ev && !!user,
    refetchInterval: (q) => (['pending', 'sending'].includes((q.state.data as any)?.email_status) ? 3000 : false),
  });
  const { data: card } = useQuery({ queryKey: ['event-card', reg?.id], queryFn: () => fetchMyCard(reg!.id), enabled: !!reg });
  const [qr, setQr] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  useEffect(() => {
    if (!reg) return;
    // Generated in the browser; the code never goes to a third-party QR service.
    QRCode.toDataURL(reg.pass_code, { width: 480, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#191f71', light: '#ffffff' } }).then(setQr);
  }, [reg?.pass_code]); // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading || session === undefined) return <EventShell title="" visual="plain" compact><div className="ev-card ev-center"><Loader2 className="h-6 w-6 animate-spin" /></div></EventShell>;
  if (!ev || !ev.is_published) return <EventUnavailable slug={slug} />;

  const shell = (child: React.ReactNode) => <EventShell title={ev.title} host={host} visual={ev.visual_key} accent={ev.accent} cover={ev.cover_url} compact>{child}</EventShell>;
  if (!user) return shell(<div className="ev-card"><h2 className="ev-step-title">Open your pass</h2><p className="ev-lead">Sign in with the email you registered with to see your pass.</p><Link className="ev-next" to={`/e/${slug}`}>Continue</Link></div>);
  if (regLoading) return shell(<div className="ev-card ev-center"><Loader2 className="h-6 w-6 animate-spin" /></div>);
  if (!reg) return shell(<div className="ev-card"><h2 className="ev-step-title">No pass yet</h2><p className="ev-lead">This account isn't registered for {ev.title} yet.</p><Link className="ev-next" to={`/e/${slug}`}>Register</Link></div>);

  const retry = async () => { setRetrying(true); await sendPassEmail(reg.id); setRetrying(false); qc.invalidateQueries({ queryKey: regKey }); };
  const status = reg.email_status;

  return shell(
    <>
      <section className="ev-pass" aria-label="Your pass">
        <div className="ev-pass-top">
          <span className="ev-pass-tag">{reg.checked_in_at ? 'Checked in' : 'Admission pass'}</span>
          <strong className="ev-pass-name">{reg.first_name} {reg.last_name}</strong>
          <span className="ev-pass-role">{reg.guest_role === 'student' ? 'Student' : reg.organization_name || 'Company representative'}</span>
        </div>
        <div className="ev-pass-qr">{qr ? <img src={qr} alt={`QR code for pass ${reg.pass_code}`} /> : <Loader2 className="h-6 w-6 animate-spin" />}</div>
        <p className="ev-pass-code" aria-label="Pass code">{reg.pass_code}</p>
        {reg.checked_in_at && <p className="ev-pass-in"><CheckCircle2 className="h-4 w-4" /> Welcome in</p>}
      </section>
      <div className="ev-mail" role="status">
        <Mail className="h-4 w-4 shrink-0" />
        {status === 'sent' && <span>We emailed this pass to {user.email}.</span>}
        {(status === 'pending' || status === 'sending') && <span>Sending your pass to {user.email}…</span>}
        {status === 'failed' && <><span>We couldn't email your pass yet. It is safe here.</span><button type="button" className="ev-link" onClick={retry} disabled={retrying}>{retrying ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCw className="h-4 w-4" />} Try again</button></>}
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
      <article className="ev-card ev-event-card">
        <p className="ev-host-dark">{host ? `Hosted by ${host}` : 'Event'}</p>
        <h2 className="ev-step-title">{ev.title}</h2>
        {ev.welcome && <p className="ev-lead">{ev.welcome}</p>}
        <EventDetails ev={ev} />
        <p className="ev-hint">Show the admission QR above at the door. Your contact card is separate and cannot be used to enter.</p>
      </article>
    </>
  );
}
