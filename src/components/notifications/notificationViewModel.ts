import { differenceInCalendarDays } from 'date-fns';
import type { Notification } from '@/services/notificationService';

export function groupNotifications(items: Notification[], unreadOnly = false, now = new Date()) {
  const groups = new Map<string, Notification[]>();
  for (const item of items) {
    if (unreadOnly && item.read_at) continue;
    const date = new Date(item.created_at);
    // The reference date is explicit so history grouping is deterministic in tests.
    const days = differenceInCalendarDays(now, date);
    const label = days === 0 ? 'Today' : days === 1 ? 'Yesterday' : days < 7 && days >= 0 ? 'This week' : 'Earlier';
    groups.set(label, [...(groups.get(label) || []), item]);
  }
  return ['Today', 'Yesterday', 'This week', 'Earlier'].flatMap(label => {
    const items = groups.get(label);
    return items ? [{ label, items }] : [];
  });
}