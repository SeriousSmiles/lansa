import { expect, test } from 'bun:test';
import { connectionPassLink, connectionScanDestination, eventAudience, openDiscoveryEvents } from './eventDiscoveryModel';

test('connection scanning starts at events rather than an arbitrary event scanner', () => {
  expect(connectionScanDestination).toBe('/events?purpose=connect');
});
test('Let’s Link invitation event never enters public RSVP discovery', () => {
  const invitation = { id: 'konekta', slug: 'konekta', title: 'Let’s Link', is_published: true, listing_status: 'unlisted' };
  expect(openDiscoveryEvents([invitation], new Set())).toEqual([]);
  expect(eventAudience('unlisted')).toBe('invitation');
});
test('only published public events not already registered appear in open discovery', () => {
  const events = [
    { id: 'open', is_published: true, listing_status: 'listed' },
    { id: 'draft', is_published: false, listing_status: 'listed' },
    { id: 'mine', is_published: true, listing_status: 'listed' },
  ];
  expect(openDiscoveryEvents(events, new Set(['mine'])).map(e => e.id)).toEqual(['open']);
  expect(eventAudience('listed')).toBe('public');
});
test('pass shortcut identifies the chosen registered event without defaulting to Let’s Link', () => {
  const registrations = [{ event_campaigns: { slug: 'konekta', title: 'Let’s Link' } }];
  expect(connectionPassLink('', registrations)).toBeNull();
  expect(connectionPassLink('other', registrations)).toBeNull();
  expect(connectionPassLink('konekta', registrations)).toEqual({ to: '/e/konekta/pass', label: 'Let’s Link pass' });
});