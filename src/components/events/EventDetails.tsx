import { CalendarDays, Clock, MapPin } from 'lucide-react';
import { eventSchedule } from '@/lib/events/contactCard';
import { parseProgram } from '@/lib/events/programModel';
import { publicSponsors, type EventCampaign } from '@/lib/events/eventModel';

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

/** Program (host-written) and approved sponsors. Sponsors stay hidden until the host adds a confirmed mark. */
export function EventProgram({ ev }: { ev: EventCampaign }) {
  const program = (ev.program || '').trim();
  const sponsors = publicSponsors(ev.sponsors);
  if (!program && !ev.host_mark && !sponsors.length) return null;
  return (
    <>
      <section className="ev-card ev-program" aria-labelledby="ev-program-h">
        <h2 id="ev-program-h" className="ev-section-title">Program</h2>
        {program
          ? <ol className="ev-timeline">{parseProgram(program).map((it, i) => <li key={i}><span className="ev-tl-time">{it.time || '•'}</span><span className="ev-tl-body"><strong>{it.title}</strong>{it.details && <small>{it.details}</small>}</span></li>)}</ol>
          : <p className="ev-hint">The student organizers will post the program here once it’s confirmed.</p>}
      </section>
      {sponsors.length > 0 && (
        <section className="ev-card ev-sponsors" aria-labelledby="ev-sponsors-h">
          <h2 id="ev-sponsors-h" className="ev-section-title">With support from</h2>
          <ul>{sponsors.map((s) => <li key={s.name}><img src={s.logo_url!} alt={s.name} /></li>)}</ul>
        </section>
      )}
    </>
  );
}
