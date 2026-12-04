import type { EventCampaign } from './eventModel';

export type EventListing = 'listed' | 'unlisted';
export const connectionScanDestination = '/events?purpose=connect';

/** Invitation distribution uses the existing unlisted setting, never a public RSVP listing. */
export function eventAudience(listing: EventListing): 'public' | 'invitation' {
  return listing === 'listed' ? 'public' : 'invitation';
}

export function openDiscoveryEvents(events: EventCampaign[], registeredIds: Set<string>) {
  return events.filter(e => e.is_published && e.listing_status === 'listed' && !registeredIds.has(e.id));
}

/** Only an explicitly selected, registered event may offer a pass shortcut. */
export function connectionPassLink(slug: string, registrations: { event_campaigns: { slug: string; title: string } | null }[]) {
  const event = registrations.find(r => r.event_campaigns?.slug === slug)?.event_campaigns;
  return event ? { to: `/e/${event.slug}/pass`, label: `${event.title} pass` } : null;
}