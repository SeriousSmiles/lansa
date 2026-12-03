import { useAuthUid } from '@/hooks/useAuthUid';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, ChevronRight, Loader2, MapPin } from 'lucide-react';
import { LightPage } from '@/components/events/LightPage';
import { fetchListedEvents, fetchMyEvents } from '@/lib/events/eventService';
import { eventSchedule } from '@/lib/events/contactCard';
import { visualSrc } from '@/lib/events/eventVisuals';

/** Published and listed events that have not ended. Unlisted events stay link-only. */
export default function EventsDiscover() {
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['listed-events'], queryFn: fetchListedEvents });
  const uid = useAuthUid();
  const { data: mine } = useQuery({ queryKey: ['my-events', uid], queryFn: fetchMyEvents, enabled: !!uid });
  const registered = new Set((mine || []).map((r: any) => r.campaign_id));
  return (
    <LightPage title="Events" eyebrow="Meet people" back={{ to: '/dashboard', label: 'Home' }} actions={<Link to="/connections" className="cx-btn cx-btn-soft">Connections</Link>}>
      {isLoading && <div className="cx-empty"><Loader2 className="h-6 w-6 animate-spin" /></div>}
      {isError && <div className="cx-empty" role="alert"><p>Events didn't load.</p><button className="cx-btn" onClick={() => refetch()}>Try again</button></div>}
      {data?.length === 0 && <div className="cx-empty"><span className="cx-empty-icon"><CalendarDays className="h-6 w-6" /></span><h2>No open events right now</h2><p>When companies and student groups publish free events on LANSA, they show up here.</p></div>}
      <div className="cx-events">{data?.map((e) => {
        const src = e.cover_url || visualSrc(e.visual_key);
        const sch = eventSchedule(e); const when = sch.date ? `${sch.date} · ${sch.time}` : null;
        const reg = registered.has(e.id);
        return (
          <Link key={e.id} to={reg ? `/e/${e.slug}/pass` : `/e/${e.slug}`} className="cx-event-card">
            <span className="cx-event-img">{src && <img src={src} alt="" />}</span>
            <span className="cx-event-body">
              <strong>{e.title}</strong>
              {when && <span><CalendarDays className="h-4 w-4" /> {when}</span>}
              {e.venue && <span><MapPin className="h-4 w-4" /> {e.venue}</span>}
              <span className="cx-event-cta">{reg ? 'Open my pass' : e.registration_open === false ? 'Registration closed' : 'Free RSVP'} <ChevronRight className="h-4 w-4" /></span>
            </span>
          </Link>);
      })}</div>
    </LightPage>
  );
}
