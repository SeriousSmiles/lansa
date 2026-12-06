import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthUid } from '@/hooks/useAuthUid';
import { fetchOrganizerEvents } from '@/lib/events/eventService';
import { eventSchedule } from '@/lib/events/contactCard';
import { LansaIcon } from '@/components/common/LansaIcon';

/** Compact quick-access card for events the signed-in user's companies host. Renders nothing when there are none. */
export function HostedEventsCard({ title = 'Your hosted events', max = 2 }: { title?: string; max?: number }) {
  const uid = useAuthUid();
  const { data } = useQuery({ queryKey: ['organizer-events', uid], queryFn: fetchOrganizerEvents, enabled: !!uid });
  if (!data?.length) return null;
  const shown = data.slice(0, max);
  return (
    <section aria-label={title} className="hx-card">
      <div className="hx-head">
        <span className="hx-eyebrow"><LansaIcon name="events" size={16} /> {title}</span>
        {data.length > max && <Link to="/organizer/events" className="hx-all">See all {data.length}</Link>}
      </div>
      {shown.map((e: any) => {
        const sch = eventSchedule(e);
        return (
          <div key={e.id} className="hx-item">
            <div className="hx-text">
              <p className="hx-title">{e.title}</p>
              <p className="hx-meta">
                <span className={`hx-pill ${e.is_published ? 'is-live' : ''}`}>{e.is_published ? 'Live' : 'Draft'}</span>
                <span className="hx-pill">{e.listing_status === 'listed' ? 'Public' : 'Invitation only'}</span>
                {sch?.date && <span className="hx-date">{sch.date}</span>}
              </p>
            </div>
            <div className="hx-actions">
              <Link to={`/organizer/events/${e.id}`} className="hx-btn is-primary">Manage</Link>
              <Link to={`/e/${e.slug}`} className="hx-btn">View page</Link>
            </div>
          </div>
        );
      })}
    </section>
  );
}
