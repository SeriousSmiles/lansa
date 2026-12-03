import { useAuthUid } from '@/hooks/useAuthUid';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Download, Loader2, ScanLine } from 'lucide-react';
import { fetchCampaignBySlug, fetchSharedCard, saveConnection } from '@/lib/events/eventService';
import { ConnectionCard, downloadVCard } from './ConnectionCard';

/** Shows a scanned/shared card and asks before saving the connection. */
export function SaveContact({ token, method, onDone }: { token: string; method: 'scan' | 'link'; onDone?: () => void }) {
  const qc = useQueryClient();
  const uid = useAuthUid();
  const { data, isLoading, isError, error } = useQuery({ queryKey: ['shared-card', uid, token], enabled: !!uid, queryFn: () => fetchSharedCard(token), retry: false });
  const { data: cardEv } = useQuery({ queryKey: ['event', data?.event_slug], queryFn: () => fetchCampaignBySlug(data!.event_slug!), enabled: !!data?.event_slug });
  const style = cardEv?.role_style;
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  if (!uid) return <div className="ev-card"><p className="ev-lead">Sign in to save this contact.</p></div>;
  if (isLoading) return <div className="ev-card ev-center"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  if (isError) return <div className="ev-card"><p className="ev-error" role="alert">{(error as Error).message.includes('sign in') ? 'Sign in to save this contact.' : 'This card could not be loaded. Check your connection and try again.'}</p></div>;
  if (!data || data.status === 'not_found') return <div className="ev-card"><h2 className="ev-step-title">Card not found</h2><p className="ev-lead">This card is not shared anymore, or the code is not a LANSA contact card.</p>{onDone && <button className="ev-link" onClick={onDone}>Scan another</button>}</div>;
  if (data.status === 'not_registered') return <div className="ev-card"><h2 className="ev-step-title">Only for {data.event_title} guests</h2><p className="ev-lead">Cards can be saved by people registered for the same event.</p><Link className="ev-next" to={`/e/${data.event_slug}`}>RSVP to {data.event_title}</Link></div>;
  if (data.status === 'self') return <div className="ev-card"><h2 className="ev-step-title">That's your own card</h2><p className="ev-lead">Ask the other person to show their card instead.</p>{onDone && <button className="ev-link" onClick={onDone}>Scan another</button>}</div>;

  const save = async () => {
    setBusy(true); setErr(null);
    try {
      const r = await saveConnection(token, method);
      if (r.status === 'created' || r.status === 'already') { setResult(r.status); qc.invalidateQueries({ queryKey: ['connections', uid] }); qc.invalidateQueries({ queryKey: ['shared-card', uid, token] }); }
      else setErr('This connection could not be saved.');
    } catch (e: any) { setErr(e.message || 'Could not save.'); } finally { setBusy(false); }
  };
  const vc = { first: data.first_name!, last: data.last_name!, org: data.organization_name, title: data.headline, phone: data.phone, email: data.email, token, eventTitle: data.event_title };
  const done = result || (data.connected ? 'already' : null);

  return (<>
    <ConnectionCard face={{ first: data.first_name!, last: data.last_name!, headline: data.headline, org: data.organization_name, role: data.guest_role!, roleStyle: style, photo: data.photo_url, eventTitle: data.event_title!, phone: data.phone, email: data.email, token }} />
    <div className="ev-card">
      {done ? <p className="ev-ok" role="status"><CheckCircle2 className="h-4 w-4" /> {result === 'created' ? `Connected with ${data.first_name}.` : `You're already connected with ${data.first_name}.`}</p>
        : <><h2 className="ev-step-title">Save {data.first_name} as a connection?</h2><p className="ev-lead">You'll both see each other in Connections, with what {data.first_name} chose to share.</p></>}
      {err && <p className="ev-error" role="alert">{err}</p>}
      <div className="ev-actions">{done ? (onDone
          ? <button type="button" className="ev-next" onClick={onDone}><ScanLine className="h-5 w-5" /> Scan the next card</button>
          : <Link className="ev-next" to={`/e/${data.event_slug}/scan`}><ScanLine className="h-5 w-5" /> Scan the next card</Link>)
        : <button type="button" className="ev-next" onClick={save} disabled={busy}>{busy ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Save connection'}</button>}</div>
      <button type="button" className="ev-link" onClick={() => downloadVCard(vc)}><Download className="h-4 w-4" /> Also add to my phone contacts (.vcf)</button>
      {done ? <Link className="ev-link" to={`/connections?event=${data.event_slug}`}>See my saved connections later</Link>
        : onDone && <button type="button" className="ev-link" onClick={onDone}>Scan another card</button>}
    </div>
  </>);
}
