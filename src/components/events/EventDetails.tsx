import { CalendarDays, MapPin } from 'lucide-react';
import { formatEventWhen } from '@/lib/events/contactCard';
import type { EventCampaign } from '@/lib/events/eventModel';

/** Date/time/place as set by the host; honest when not announced yet. */
export function EventDetails({ ev }: { ev: EventCampaign }) {
  const tz = ev.timezone || 'America/Curacao';
  const when = formatEventWhen(ev.starts_at ?? null, ev.ends_at ?? null, tz);
  if (!when && !ev.venue) return <p className="ev-hint">Date, time and place will be shared by the host.</p>;
  return (
    <ul className="ev-facts">
      {when && <li><CalendarDays className="h-4 w-4" /><span>{when}{tz !== 'America/Curacao' ? ` (${tz.replace('_', ' ')})` : ''}</span></li>}
      {ev.venue && <li><MapPin className="h-4 w-4" /><span>{ev.venue}</span></li>}
    </ul>
  );
}
