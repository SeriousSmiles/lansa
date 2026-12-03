import { CalendarDays, Clock, MapPin } from 'lucide-react';
import { eventSchedule } from '@/lib/events/contactCard';
import type { EventCampaign } from '@/lib/events/eventModel';

/** Date, time and place exactly as the host set them; never invents a start hour. */
export function EventDetails({ ev }: { ev: EventCampaign }) {
  const { date, time } = eventSchedule(ev);
  if (!date && !ev.venue) return <p className="ev-hint">Date, time and place will be shared by the host.</p>;
  return (
    <ul className="ev-facts">
      {date && <li><CalendarDays className="h-4 w-4" /><span>{date}</span></li>}
      {time && <li><Clock className="h-4 w-4" /><span>{time}</span></li>}
      {ev.venue && <li><MapPin className="h-4 w-4" /><span>{ev.venue}</span></li>}
    </ul>
  );
}

/** One compact line of structured details for the photo header (light on dark). */
export function EventHeadFacts({ ev }: { ev: EventCampaign }) {
  const { date, time } = eventSchedule(ev);
  const parts = [date, time, ev.venue].filter(Boolean) as string[];
  if (!parts.length) return null;
  return <p className="ev-head-facts">{parts.join(" · ")}</p>;
}
