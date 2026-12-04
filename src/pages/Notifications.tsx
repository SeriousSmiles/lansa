import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useAuth, useUserState } from '@/contexts/UnifiedAuthProvider';
import { PortalPageShell } from '@/components/dashboard/portal/PortalPageShell';
import { EmployerHeader } from '@/components/mobile/employer/employerUi';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Illustration } from '@/components/common/Illustration';
import { LansaIcon } from '@/components/common/LansaIcon';
import { notificationService } from '@/services/notificationService';
import { productUpdatesService } from '@/services/productUpdatesService';
import { NotificationItem } from '@/components/notifications/NotificationItem';
import { ProductUpdateItem } from '@/components/notifications/ProductUpdateItem';
import { groupNotifications } from '@/components/notifications/notificationViewModel';
import { useNotifications } from '@/contexts/NotificationContext';
import { toast } from 'sonner';

export default function Notifications() {
  const { user } = useAuth();
  const { userType } = useUserState();
  const navigate = useNavigate();
  const [tab, setTab] = useState('activity');
  const [marking, setMarking] = useState(false);
  const { unreadCount, unseenUpdatesCount, refreshCounts, markAllAsRead } = useNotifications();
  const history = useInfiniteQuery({
    queryKey: ['notification-history', user?.id, 'activity'],
    queryFn: ({ pageParam }) => notificationService.getAllNotifications(50, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => last.length === 50 ? pages.length * 50 : undefined,
    enabled: !!user?.id,
    staleTime: 30_000,
  });
  const updates = useQuery({
    queryKey: ['notification-history', user?.id, 'updates'],
    queryFn: () => productUpdatesService.getRecentUpdates(20),
    enabled: !!user?.id && tab === 'updates',
    staleTime: 60_000,
  });
  const groups = groupNotifications(history.data?.pages.flat() || [], tab === 'unread');
  const loading = tab === 'updates' ? updates.isLoading : history.isLoading;
  const failed = tab === 'updates' ? updates.isError : history.isError;
  const count = tab === 'updates' ? unseenUpdatesCount : unreadCount;
  const markAll = async () => {
    setMarking(true);
    try {
      if (tab === 'updates') {
        await productUpdatesService.markAllUpdatesAsSeen();
        await refreshCounts();
      } else {
        await markAllAsRead();
        await history.refetch();
      }
    } catch { toast.error('Could not update your activity. Please try again.'); }
    finally { setMarking(false); }
  };
  const actions = <Button variant="ghost" size="icon" className="min-h-11 min-w-11" disabled={!count || marking} onClick={markAll} aria-label={tab === 'updates' ? 'Mark all updates as seen' : 'Mark all notifications as read'} title={tab === 'updates' ? 'Mark all updates as seen' : 'Mark all notifications as read'}><LansaIcon name="check" size={23} /></Button>;
  const content = <div className="nt-screen w-full min-w-0">
    <div className="lg:hidden"><EmployerHeader title="Notifications" onBack={() => navigate(userType === 'employer' ? '/employer-dashboard?tab=home' : '/dashboard')} backLabel="Back to Home" actions={actions} /></div>
    <header className="nt-desktop-head hidden lg:flex"><h1>Notifications</h1>{actions}</header>
    <div className="nt-filters">
      <Tabs value={tab} onValueChange={setTab} className="w-full">
        <TabsList className="nt-tabs">
          <TabsTrigger value="activity">Activity</TabsTrigger>
          <TabsTrigger value="unread">Unread{unreadCount > 0 && <span className="nt-count">{unreadCount}</span>}</TabsTrigger>
          <TabsTrigger value="updates">Updates{unseenUpdatesCount > 0 && <span className="nt-count">{unseenUpdatesCount}</span>}</TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
    <div className="nt-content" role="tabpanel" aria-label={tab === 'updates' ? 'LANSA updates' : tab === 'unread' ? 'Unread activity' : 'All activity'}>
      {loading ? <div role="status" aria-label="Loading notifications" className="nt-loading">{[0,1,2,3].map(i=><div key={i} className="flex gap-3 py-5"><span className="ee-skeleton h-11 w-11 shrink-0 rounded-lg" /><span className="flex-1 space-y-2"><span className="ee-skeleton block h-4 w-3/4" /><span className="ee-skeleton block h-3 w-full" /></span></div>)}</div>
      : failed ? <div role="alert" className="nt-empty"><LansaIcon name="refresh" size={36} /><h2>Activity couldn’t load</h2><Button variant="outline" onClick={() => tab === 'updates' ? updates.refetch() : history.refetch()}>Try again</Button></div>
      : tab === 'updates' ? updates.data?.length ? <div className="nt-update-list">{updates.data.map(update=><ProductUpdateItem key={update.id} update={update} />)}</div> : <Empty title="No updates yet" />
      : groups.length ? groups.map(group=><section key={group.label} className="nt-group" aria-label={group.label}><h2>{group.label}</h2>{group.items.map(notification=><NotificationItem key={notification.id} notification={notification} onChanged={() => { void history.refetch(); }} />)}</section>) : <Empty title={tab === 'unread' ? 'You’re all caught up' : 'All quiet for now'} />}
      {tab !== 'updates' && history.hasNextPage && <div className="nt-more"><Button variant="outline" disabled={history.isFetchingNextPage} onClick={() => history.fetchNextPage()}>{history.isFetchingNextPage ? 'Loading…' : 'Load older activity'}</Button></div>}
    </div>
  </div>;
  return <PortalPageShell fullBleed className={userType === 'employer' ? 'employer-theme' : 'seeker-theme'}>{content}</PortalPageShell>;
}

function Empty({ title }: { title: string }) {
  return <div className="nt-empty"><Illustration name="notifications" size={150} /><h2>{title}</h2></div>;
}
