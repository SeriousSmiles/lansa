import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { EventShell } from '@/components/events/EventShell';
import { QrScanner } from '@/components/events/QrScanner';
import { SaveContact } from '@/components/events/SaveContact';
import { EventUnavailable, useSession } from './EventCampaign';
import { fetchCampaignBySlug, fetchHostName } from '@/lib/events/eventService';
import { classifyScan } from '@/lib/events/contactCard';

/** In-event contact scanner: camera, photo upload or pasted link, then a confirm step. */
export default function EventScan() {
  const { slug = '' } = useParams();
  const session = useSession();
  const { data: ev, isLoading } = useQuery({ queryKey: ['event', slug], queryFn: () => fetchCampaignBySlug(slug) });
  const { data: host } = useQuery({ queryKey: ['event-host', slug], queryFn: () => fetchHostName(slug), enabled: !!ev?.is_published });
  const [token, setToken] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [paste, setPaste] = useState('');

  if (isLoading || session === undefined) return <EventShell title="" visual="plain" compact bare><div className="ev-card ev-center"><Loader2 className="h-6 w-6 animate-spin" /></div></EventShell>;
  if (!ev || !ev.is_published) return <EventUnavailable slug={slug} />;
  const handle = (text: string) => {
    const r = classifyScan(text);
    if (r.kind === 'contact') { setMsg(null); setToken(r.token); }
    else if (r.kind === 'pass') setMsg("That's an admission pass for the door, not a contact card. Ask them to flip their connection card.");
    else setMsg('That code is not a LANSA contact card.');
  };

  return (
    <EventShell title={ev.title} host={host} visual={ev.visual_key} accent={ev.accent} cover={ev.cover_url} brand={ev.brand_color} mark={ev.host_mark} compact bare>
      <div className="ev-cardbar">
        <Link to={`/e/${slug}/pass`} className="ev-tool is-quiet"><ArrowLeft className="h-4 w-4" /> Back to my pass</Link>
        <span className="ev-scanbar-title">{ev.title}</span>
      </div>
      {!session?.user ? <div className="ev-card"><p className="ev-lead">Sign in to save connections.</p><Link className="ev-next" to={`/e/${slug}`}>Continue</Link></div>
        : token ? <SaveContact token={token} method="scan" onDone={() => setToken(null)} />
        : <div className="ev-card">
            <h2 className="ev-step-title">Scan a connection card</h2>
            <p className="ev-lead">Point your camera at the QR on the back of someone's card.</p>
            <QrScanner onResult={handle} label="Camera off" />
            {msg && <p className="ev-error" role="alert">{msg}</p>}
            <form className="ev-paste" onSubmit={(e) => { e.preventDefault(); handle(paste); }}>
              <label className="ev-field"><span>Or paste a card link</span><input value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="https://lansa.online/c/…" /></label>
              <button type="submit" className="ev-ghost">Open</button>
            </form>
          </div>}
    </EventShell>
  );
}
