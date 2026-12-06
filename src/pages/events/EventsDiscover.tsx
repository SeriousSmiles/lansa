import { HostedEventsCard } from '@/components/events/HostedEventsCard';
import { useAuthUid } from '@/hooks/useAuthUid';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, ChevronRight, Loader2, MapPin, ScanLine } from 'lucide-react';
import { LightPage } from '@/components/events/LightPage';
import { Button } from '@/components/ui/button';
import { fetchListedEvents, fetchMyEvents } from '@/lib/events/eventService';
import { eventSchedule } from '@/lib/events/contactCard';
import { visualSrc } from '@/lib/events/eventVisuals';
import { openDiscoveryEvents } from '@/lib/events/eventDiscoveryModel';
import type { EventCampaign } from '@/lib/events/eventModel';
import { eventHostMark } from '@/lib/events/eventHostMarks';
import { LansaIcon } from '@/components/common/LansaIcon';

export default function EventsDiscover() {
  const [sp] = useSearchParams();
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['listed-events'], queryFn: fetchListedEvents });
  const uid = useAuthUid();
  const { data: mine, isLoading: mineLoading, isError: mineError, refetch: retryMine } = useQuery({ queryKey: ['my-events', uid], queryFn: fetchMyEvents, enabled: !!uid });
  const registered = new Set<string>((mine || []).map(r => r.campaign_id));
  const personal: EventCampaign[] = (mine || []).map(r => r.event_campaigns).filter(Boolean);
  const discover = openDiscoveryEvents(data || [], registered);
  const connecting = sp.get('purpose') === 'connect';
  return (
    <LightPage title="Events" eyebrow="Meet people" back={{ to: '/dashboard', label: 'Home' }} actions={<Button asChild variant="outline" className="cx-btn cx-btn-soft"><Link to="/connections">Connections</Link></Button>}>
      {connecting && <aside role="status" className="mb-6 space-y-2 rounded-lg border border-border bg-card p-5 text-card-foreground">
        <h2 className="flex items-center gap-2 text-lg font-semibold"><ScanLine className="h-5 w-5" /> Connect at an event</h2>
        <p className="text-sm text-muted-foreground">Scanning connection cards and making connections is only available within events. Choose an event you’re registered for, then open its card scanner.</p>
      </aside>}
      <div className="mb-8"><HostedEventsCard title="Events you organize" max={5} /></div>
      <section className="mb-8 space-y-4" aria-labelledby="your-events-title">
        <h2 id="your-events-title" className="text-xl font-semibold">Your events</h2>
        {mineLoading && <Loader2 aria-label="Loading your events" className="h-6 w-6 animate-spin" />}
        {mineError && <div role="alert"><p>Your events didn’t load.</p><Button variant="outline" onClick={() => retryMine()}>Try again</Button></div>}
        {mine && personal.length === 0 && <p className="text-muted-foreground">Your registered events will appear here. For an invitation event, use the QR code or link shared by its organizer.</p>}
        <div className="cx-events">{personal.map(e => <EventItem key={e.id} event={e} registered connecting={connecting} />)}</div>
      </section>
      <section className="space-y-4" aria-labelledby="open-events-title">
        <h2 id="open-events-title" className="text-xl font-semibold">Open events</h2>
        {isLoading && <Loader2 aria-label="Loading open events" className="h-6 w-6 animate-spin" />}
        {isError && <div role="alert"><p>Open events didn’t load.</p><Button variant="outline" onClick={() => refetch()}>Try again</Button></div>}
        {data && discover.length === 0 && <div className="cx-empty"><span className="cx-empty-icon"><CalendarDays className="h-6 w-6" /></span><h2>No open events right now</h2><p>Invitation events are shared directly by their organizers, not listed here for public RSVP.</p></div>}
        <div className="cx-events">{discover.map(e => <EventItem key={e.id} event={e} registered={false} connecting={false} />)}</div>
      </section>
    </LightPage>
  );
}

function EventItem({ event: e, registered, connecting }: { event: EventCampaign; registered: boolean; connecting: boolean }) {
  const mark = eventHostMark(e.host_mark);
  const src = e.cover_url || mark?.cover || visualSrc(e.visual_key);
  const sch = eventSchedule(e);
  const target = registered ? `/e/${e.slug}/${connecting ? 'scan' : 'pass'}` : `/e/${e.slug}`;
  return <article className="cx-event-card">
    {src && <Link to={target} className="cx-event-img" aria-label={e.title}><img src={src} alt="" loading="lazy" /></Link>}
    <div className="cx-event-body">
      {mark && <div className="cx-event-hosts"><span>Organized by</span><img src={mark.src} alt={mark.alt} /></div>}
      <div className="cx-event-heading">
        {registered && <p className="cx-event-status"><LansaIcon name="check" size={14} />{e.listing_status === 'unlisted' ? 'Invitation event · Registered' : 'Registered'}</p>}
        <h3>{e.title}</h3>
      </div>
      <div className="cx-event-facts">
        {sch.date && <div className="cx-event-fact"><LansaIcon name="events" size={20} /><div><p>{sch.date}</p>{sch.time && <p className="cx-event-time">{sch.time}</p>}</div></div>}
        {e.venue && <div className="cx-event-fact"><MapPin size={20} aria-hidden /><p>{e.venue}</p></div>}
      </div>
      <Button asChild variant="outline" className="cx-event-cta"><Link to={target}>{registered ? connecting ? 'Scan a connection card' : 'Open my pass' : e.registration_open === false ? 'Registration closed' : 'Free RSVP'}<LansaIcon name="chevron" size={18} /></Link></Button>
    </div>
  </article>;
}