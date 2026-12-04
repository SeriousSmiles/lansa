/**
 * Notification Item Component
 * Individual notification display
 */

import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { useState } from 'react';
import { LansaIcon, type LansaIconName } from '@/components/common/LansaIcon';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useNotifications } from '@/contexts/NotificationContext';
import type { Notification } from '@/services/notificationService';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useNotificationPerson } from '@/hooks/useNotificationPerson';

interface NotificationItemProps {
  notification: Notification;
  onChanged?: () => void;
}

const iconMap: Partial<Record<Notification['type'], LansaIconName>> = {
  org_request_received: 'connections', org_request_approved: 'check', org_request_rejected: 'close',
  org_invitation_received: 'company', org_member_joined: 'connections', org_role_changed: 'certified',
  job_application_received: 'apply', job_application_status_changed: 'jobs', match_created: 'connections',
  employer_interest_received: 'connections', employer_nudge_received: 'profile', chat_request_received: 'inbox',
  chat_request_accepted: 'inbox', message_received: 'inbox', system_update: 'bell',
};

export function NotificationItem({ notification, onChanged }: NotificationItemProps) {
  const { markAsRead, deleteNotification } = useNotifications();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const icon = iconMap[notification.type] || 'bell';
  const isUnread = !notification.read_at;
  const person = useNotificationPerson(notification.metadata);
  const tone = icon === 'connections' ? 'coral' : icon === 'jobs' || icon === 'apply' ? 'mango' : 'lagoon';

  const handleClick = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (isUnread) { await markAsRead(notification.id); onChanged?.(); }
      if (notification.action_url) navigate(notification.action_url);
    } catch { toast.error('Could not open this notification. Please try again.'); }
    finally { setBusy(false); }
  };
  const handleDelete = async () => {
    setBusy(true);
    try { await deleteNotification(notification.id); onChanged?.(); }
    catch { toast.error('Could not dismiss this notification. Please try again.'); }
    finally { setBusy(false); }
  };

  return (
    <div className={`nt-row nt-tone-${tone}${isUnread ? ' is-unread' : ''}`}>
      <Button variant="ghost" className="nt-row-main" onClick={handleClick} disabled={busy}>
        <span className="nt-avatar">
          <Avatar className="h-11 w-11 rounded-lg">
            <AvatarImage src={person?.image || undefined} alt={person?.name || ''} className="object-cover" />
            <AvatarFallback className="nt-avatar-fallback"><LansaIcon name={icon} size={23} /></AvatarFallback>
          </Avatar>
          {person?.image && <span className="nt-avatar-badge"><LansaIcon name={icon} size={12} /></span>}
        </span>
        <span className="nt-row-copy">
          <span className="nt-row-title">{notification.title}</span>
          <span className="nt-row-message">{notification.message}</span>
          <span className="nt-row-time">{formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}{notification.action_url && <LansaIcon name="chevron" size={14} />}</span>
        </span>
        {isUnread && <span className="nt-unread-dot" aria-label="Unread" />}
      </Button>
      <Button variant="ghost" size="icon" className="nt-dismiss" disabled={busy} onClick={handleDelete} aria-label={`Dismiss ${notification.title}`} title="Dismiss notification"><LansaIcon name="close" size={16} /></Button>
    </div>
  );
}
