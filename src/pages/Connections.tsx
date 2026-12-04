import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Briefcase, Download, Loader2, Mail, MessageCircle, Phone, Search, ScanLine, UserRound, Users } from 'lucide-react';
import { LightPage } from '@/components/events/LightPage';
import { downloadVCard } from '@/components/events/ConnectionCard';
import { fetchConnections, fetchMyEvents } from '@/lib/events/eventService';
import { roleText } from '@/lib/events/eventModel';
import { formatPhone } from '@/lib/events/contactCard';
import { useUnifiedAuth } from '@/contexts/UnifiedAuthProvider';
import { useAuthUid } from '@/hooks/useAuthUid';
import { Button } from '@/components/ui/button';
import { connectionPassLink, connectionScanDestination } from '@/lib/events/eventDiscoveryModel';

const ROLES = [['all', 'Everyone'], ['student', 'Individuals'], ['company', 'Organization reps']] as const;

/** People you connected with at events. Visible only to the two people in each connection. */
export default function Connections() {
  const [sp, setSp] = useSearchParams();
  const q = sp.get('q') || '';
  const role = (ROLES.some(([k]) => k === sp.get('role')) ? sp.get('role') : 'all') as string;
  const event = sp.get('event') || '';
  const { userType, hasCompletedOnboarding } = useUnifiedAuth();
  const uid = useAuthUid();
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['connections', uid], queryFn: fetchConnections, enabled: !!uid });
  const { data: mine } = useQuery({ queryKey: ['my-events', uid], queryFn: fetchMyEvents, enabled: !!uid });
  const setParam = (k: string, v: string) => setSp((p) => { if (v && v !== 'all') p.set(k, v); else p.delete(k); return p; }, { replace: true });

  const events = useMemo(() => {
    const m = new Map<string, string>();
    (mine || []).forEach((r: any) => r.event_campaigns && m.set(r.event_campaigns.slug, r.event_campaigns.title));
    (data || []).forEach((c) => m.set(c.event_slug, c.event_title));
    return [...m.entries()];
  }, [mine, data]);
  const styles = useMemo(() => new Map<string, string>((mine || []).filter((r: any) => r.event_campaigns).map((r: any) => [r.event_campaigns.slug, r.event_campaigns.role_style])), [mine]);
  const list = (data || []).filter((c) => (role === 'all' || c.guest_role === role) && (!event || c.event_slug === event)
    && (!q || `${c.first_name} ${c.last_name} ${c.organization_name || ''} ${c.headline || ''}`.toLowerCase().includes(q.toLowerCase())));
  const passLink = connectionPassLink(event, mine || []);
  const isSeeker = userType === 'job_seeker';

  return (
    <LightPage title="Connections" eyebrow="Your network"
      back={passLink || { to: '/events', label: 'Events' }}
      actions={<Button asChild className="cx-btn"><Link to={connectionScanDestination}><ScanLine className="h-4 w-4" /> Scan a card</Link></Button>}>
      <div className="cx-tools">
        <label className="cx-search"><Search className="h-4 w-4" /><input aria-label="Search connections" placeholder="Search name or company" value={q} onChange={(e) => setParam('q', e.target.value)} /></label>
        <div className="cx-seg" role="group" aria-label="Filter by role">{ROLES.map(([k, l]) => <button key={k} type="button" aria-pressed={role === k} className={role === k ? 'is-on' : ''} onClick={() => setParam('role', k)}>{l}</button>)}</div>
        {events.length > 1 && <select aria-label="Filter by event" className="cx-select" value={event} onChange={(e) => setParam('event', e.target.value)}><option value="">All events</option>{events.map(([s, t]) => <option key={s} value={s}>{t}</option>)}</select>}
      </div>

      {isLoading && <div className="cx-empty"><Loader2 className="h-6 w-6 animate-spin" /></div>}
      {isError && <div className="cx-empty" role="alert"><p>Your connections didn't load.</p><button className="cx-btn" onClick={() => refetch()}>Try again</button></div>}
      {data && data.length === 0 && <div className="cx-empty"><span className="cx-empty-icon"><Users className="h-6 w-6" /></span><h2>No connections yet</h2>
        <p>At an event, scan someone's connection card or open their card link. Saved connections appear here for both of you.</p>
        <Button asChild variant="outline" className="cx-btn"><Link to={connectionScanDestination}><ScanLine className="h-4 w-4" /> Scan a card</Link></Button></div>}
      {data && data.length > 0 && list.length === 0 && <div className="cx-empty"><p>No connections match these filters.</p></div>}

      <ul className="cx-list">{list.map((c) => {
        const vc = { first: c.first_name, last: c.last_name, org: c.organization_name, title: c.headline, phone: c.phone, email: c.email, token: c.share_token || '', eventTitle: c.event_title };
        return (
          <li key={c.connection_id} className="cx-item">
            {c.photo_url ? <img className="cx-avatar" src={c.photo_url} alt="" /> : <span className="cx-avatar" aria-hidden="true">{c.first_name[0]}{c.last_name[0]}</span>}
            <div className="min-w-0 flex-1">
              <p className="cx-item-name">{c.first_name} {c.last_name}</p>
              <p className="cx-item-sub">{roleText(c.guest_role === 'company' ? 'company' : 'student', styles.get(c.event_slug)).label}{c.organization_name ? ` · ${c.organization_name}` : ''}{c.headline ? ` · ${c.headline}` : ''}</p>
              <p className="cx-item-meta">Met at {c.event_title} · {new Date(c.created_at).toLocaleDateString()}</p>
              <div className="cx-item-actions">
                {c.phone && <a className="cx-chip-l" href={`tel:${c.phone}`} aria-label={`Call ${c.first_name}`}><Phone className="h-4 w-4" /> {formatPhone(c.phone)}</a>}
                {c.phone && <a className="cx-chip-l" href={`https://wa.me/${c.phone.slice(1)}`} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${c.first_name}`}><MessageCircle className="h-4 w-4" /> WhatsApp</a>}
                {c.email && <a className="cx-chip-l" href={`mailto:${c.email}`} aria-label={`Email ${c.first_name}`}><Mail className="h-4 w-4" /> Email</a>}
                {c.share_token && <button type="button" className="cx-chip-l" onClick={() => downloadVCard(vc)}><Download className="h-4 w-4" /> Save contact</button>}
              </div>
            </div>
          </li>);
      })}</ul>

      {(!hasCompletedOnboarding || isSeeker) && <aside className="cx-later">
        <p className="cx-eyebrow">When you're ready</p>
        <h2>Turn these connections into opportunities</h2>
        <div className="cx-later-row">
          <Link className="cx-btn cx-btn-soft" to={hasCompletedOnboarding ? '/profile' : '/onboarding'}><UserRound className="h-4 w-4" /> Build my profile & CV</Link>
          <Link className="cx-btn cx-btn-soft" to={hasCompletedOnboarding ? '/jobs' : '/onboarding'}><Briefcase className="h-4 w-4" /> Explore opportunities</Link>
        </div>
      </aside>}
    </LightPage>
  );
}
