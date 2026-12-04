import { expect, test } from 'bun:test';
import { groupNotifications } from './notificationViewModel';
import { PRIVATE_EVENT_QUERY_ROOTS } from '@/lib/events/eventModel';

test('activity groups separate old history from current notifications', () => {
  const now = new Date('2026-12-04T12:00:00');
  const items = [{id:'old',created_at:'2026-05-01T12:00:00'}, {id:'today',created_at:'2026-12-04T10:00:00'}, {id:'yesterday',created_at:'2026-12-03T10:00:00'}];
  expect(groupNotifications(items,false,now).map(g=>[g.label,g.items[0].id])).toEqual([['Today','today'],['Yesterday','yesterday'],['Earlier','old']]);
});

test('unread filter excludes read activity without discarding unread older items', () => {
  const items = [{id:'read',created_at:'2026-12-04T10:00:00',read_at:'2026-12-04T11:00:00'}, {id:'unread',created_at:'2026-05-01T12:00:00'}];
  expect(groupNotifications(items,true,new Date('2026-12-04T12:00:00')).flatMap(g=>g.items.map(n=>n.id))).toEqual(['unread']);
});

test('notification history participates in account-change cache cleanup', () => {
  expect(PRIVATE_EVENT_QUERY_ROOTS).toContain('notification-history');
});