import { useQuery } from '@tanstack/react-query';
import { fetchMyEvents } from '@/lib/events/eventService';
import { useAuthUid } from '@/hooks/useAuthUid';
import { EventJourneyCard } from './EventJourney';

/** Home shows the resumable event journey only to people who registered for an event. */
export function EventJourneyHome() {
  const uid = useAuthUid();
  const { data } = useQuery({ queryKey: ['my-events', uid], queryFn: fetchMyEvents, enabled: !!uid });
  return data && data.length > 0 ? <EventJourneyCard /> : null;
}
