import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { LoadingSpinner } from '@/components/loading/LoadingSpinner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ColorChip } from '@/components/admin/ColorChip';
import { getEffectiveColor, INTENT_CONFIG, UserColor, IntentStage } from '@/utils/adminColors';
import { RefreshCw, Download, Info, AlertCircle } from 'lucide-react';
import { ProfileCompletionFunnelPanel } from '@/components/admin/ProfileCompletionFunnelPanel';
import { UserDrawer } from '@/components/admin/UserDrawer';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { EnhancedFiltersPanel, FilterOptions } from '@/components/admin/EnhancedFiltersPanel';
import { BulkActionsToolbar } from '@/components/admin/BulkActionsToolbar';
import { useAdminExport, useAdminMembers, useAdminOverview } from '@/hooks/admin/useAdminData';
import { AdminStat } from '@/components/admin/adminUi';
import { EXPORTS } from '@/lib/admin/adminExport';
import { SEGMENTS, pct, segmentMatrix, userTypeLabel } from '@/lib/admin/adminModel';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '@/components/ui/checkbox';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

function InfoTooltip({ content }: { content: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Info className="h-3 w-3 text-muted-foreground/50 cursor-help shrink-0" />
      </TooltipTrigger>
      <TooltipContent className="max-w-xs text-xs leading-relaxed">
        {content}
      </TooltipContent>
    </Tooltip>
  );
}

export default function AdminUsers() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(new Set());
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  
  const [searchParams] = useSearchParams();
  const { exportRows } = useAdminExport();
  const { data: overview } = useAdminOverview();
  const { data: members } = useAdminMembers();
  // Account type, certification and sign-in come from the admin summary, not the profile copy.
  const memberMap = useMemo(() => new Map((members ?? []).map((m) => [m.user_id, m])), [members]);

  const [filters, setFilters] = useState<FilterOptions>({
    search: searchParams.get('search') ?? '',
    colorFilter: 'all',
    userType: 'all',
    certifiedFilter: 'all',
    onboardingFilter: 'all',
    intentFilter: 'all',
    visibilityFilter: 'all',
    dateRange: 'all',
  });

  // ── Realtime: auto-refresh table when user_profiles changes ──────────────
  useEffect(() => {
    const channel = supabase
      .channel('admin-users-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'user_profiles' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['admin-users'] });
          queryClient.invalidateQueries({ queryKey: ['admin-dataset'] });
          queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [queryClient]);

  const { data: profileRows, isLoading, refetch } = useQuery({
    queryKey: ['admin-users', filters],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      let filtered = data || [];
      
      if (filters.search.trim()) {
        const search = filters.search.toLowerCase();
        filtered = filtered.filter(u => 
          u.name?.toLowerCase().includes(search) || 
          u.email?.toLowerCase().includes(search)
        );
      }
      
      if (filters.colorFilter !== 'all') {
        filtered = filtered.filter(u => getEffectiveColor(u.color_admin, u.color_auto) === filters.colorFilter);
      }
      
      if (filters.onboardingFilter === 'completed') {
        filtered = filtered.filter(u => u.onboarding_completed);
      } else if (filters.onboardingFilter === 'incomplete') {
        filtered = filtered.filter(u => !u.onboarding_completed);
      }
      
      if (filters.intentFilter !== 'all') {
        if (filters.intentFilter === 'none') {
          filtered = filtered.filter(u => !u.intent);
        } else {
          filtered = filtered.filter(u => u.intent === filters.intentFilter);
        }
      }
      
      if (filters.visibilityFilter === 'visible') {
        filtered = filtered.filter(u => u.visible_to_employers);
      } else if (filters.visibilityFilter === 'hidden') {
        filtered = filtered.filter(u => !u.visible_to_employers);
      }
      
      return filtered;
    }
  });

  const isCertified = (u: { user_id: string; certified?: boolean | null }) => memberMap.get(u.user_id)?.certified ?? !!u.certified;
  const typeOf = (userId: string) => memberMap.get(userId)?.user_type ?? 'not_set';
  const lastSeenOf = (u: { user_id: string; last_active_at?: string | null }) => memberMap.get(u.user_id)?.last_seen ?? u.last_active_at ?? null;

  const users = useMemo(() => {
    let list = profileRows ?? [];
    if (filters.certifiedFilter === 'certified') list = list.filter((u) => isCertified(u));
    else if (filters.certifiedFilter === 'not_certified') list = list.filter((u) => !isCertified(u));
    if (filters.userType !== 'all') list = list.filter((u) => typeOf(u.user_id) === filters.userType);
    if (filters.dateRange !== 'all') {
      const days = filters.dateRange === '7days' ? 7 : filters.dateRange === '30days' ? 30 : 90;
      const since = Date.now() - days * 86_400_000;
      list = list.filter((u) => { const seen = lastSeenOf(u); return !!seen && new Date(seen).getTime() > since; });
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileRows, memberMap, filters.certifiedFilter, filters.userType, filters.dateRange]);

  const authDataMap = useMemo(() => new Map((members ?? []).map((m) => [m.user_id, m.last_sign_in_at])), [members]);

  const { containerRef, isRefreshing: isPulling } = usePullToRefresh({
    onRefresh: async () => {
      await refetch();
    }
  });

  const bulkUpdateMutation = useMutation({
    mutationFn: async ({ userIds, updates }: { 
      userIds: string[]; 
      updates: { color_admin?: UserColor | null; intent?: IntentStage } 
    }) => {
      const { error } = await supabase
        .from('user_profiles')
        .update(updates)
        .in('user_id', userIds);

      if (error) throw error;

      await supabase.rpc('log_admin_action', {
        p_action: 'bulk_update_users',
        p_metadata: { userIds, updates, count: userIds.length }
      });
    },
    onSuccess: () => {
      toast({ title: 'Users updated successfully' });
      setSelectedUserIds(new Set());
      refetch();
    },
    onError: (error: any) => {
      toast({ 
        title: 'Error updating users', 
        description: error.message, 
        variant: 'destructive' 
      });
    }
  });

  const deleteUsersMutation = useMutation({
    mutationFn: async (userIds: string[]) => {
      const { error } = await supabase
        .from('user_profiles')
        .delete()
        .in('user_id', userIds);

      if (error) throw error;

      await supabase.rpc('log_admin_action', {
        p_action: 'bulk_delete_users',
        p_metadata: { userIds, count: userIds.length }
      });
    },
    onSuccess: () => {
      toast({ title: 'Users deleted successfully' });
      setSelectedUserIds(new Set());
      setShowDeleteDialog(false);
      refetch();
    },
    onError: (error: any) => {
      toast({ 
        title: 'Error deleting users', 
        description: error.message, 
        variant: 'destructive' 
      });
    }
  });

  const handleSelectAll = (checked: boolean) => {
    if (checked && users) {
      setSelectedUserIds(new Set(users.map(u => u.user_id)));
    } else {
      setSelectedUserIds(new Set());
    }
  };

  const handleSelectUser = (userId: string, checked: boolean) => {
    const newSelection = new Set(selectedUserIds);
    if (checked) {
      newSelection.add(userId);
    } else {
      newSelection.delete(userId);
    }
    setSelectedUserIds(newSelection);
  };

  const exportMembers = (ids: string[]) => {
    const rows = ids.map((id) => memberMap.get(id)).filter(Boolean) as unknown as Record<string, unknown>[];
    exportRows('Members', EXPORTS.users.file, rows, EXPORTS.users.columns);
  };
  const handleExportSelected = () => exportMembers(Array.from(selectedUserIds));
  const handleExportAll = () => exportMembers((users ?? []).map((u) => u.user_id));

  const handleAssignColor = (color: UserColor | null) => {
    bulkUpdateMutation.mutate({
      userIds: Array.from(selectedUserIds),
      updates: { color_admin: color }
    });
  };

  const handleAssignIntent = (intent: IntentStage) => {
    bulkUpdateMutation.mutate({
      userIds: Array.from(selectedUserIds),
      updates: { intent }
    });
  };

  const handleDeleteSelected = () => {
    setShowDeleteDialog(true);
  };

  const confirmDelete = () => {
    deleteUsersMutation.mutate(Array.from(selectedUserIds));
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      colorFilter: 'all',
      userType: 'all',
      certifiedFilter: 'all',
      onboardingFilter: 'all',
      intentFilter: 'all',
      visibilityFilter: 'all',
      dateRange: 'all',
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <TooltipProvider delayDuration={200}>
      <div ref={containerRef}>
        {isPulling && (
          <div className="text-center py-2 md:hidden">
            <RefreshCw className="h-5 w-5 animate-spin mx-auto text-primary" />
          </div>
        )}

        {/* Incomplete signups panel */}
        <ProfileCompletionFunnelPanel />
        
        {/* Stats Overview */}
        <div className="ad-stats mb-4 md:mb-6">
          <AdminStat label="Accounts" value={overview?.accounts.total ?? '–'} hint={overview ? `${overview.accounts.with_profile} with a profile (listed here), ${overview.accounts.without_profile} without` : undefined} />
          <AdminStat label="Seen in the last 30 days" value={overview?.accounts.active_30d ?? '–'} hint="Signed in or did something in the app" />
          <AdminStat label="Certified" value={overview?.certification.certified ?? '–'} hint={overview ? `${overview.certification.verified} verified for employers` : undefined} />
          {SEGMENTS.map((seg) => {
            const matrix = overview ? segmentMatrix(overview.segments) : null;
            return <AdminStat key={seg.key} tone={seg.tone} label={seg.label} value={matrix ? matrix.totals[seg.key] : '–'} hint={matrix ? `${pct(matrix.totals[seg.key], matrix.total)}% · ${seg.meaning}` : seg.meaning} />;
          })}
        </div>

        {/* Enhanced Filters */}
        <div className="mb-4 md:mb-6">
          <EnhancedFiltersPanel
            filters={filters}
            onFiltersChange={setFilters}
            onClearFilters={clearFilters}
          />
        </div>

        {/* Toolbar */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">
              {users?.length || 0} of {profileRows?.length || 0} members shown
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportAll}
          >
            <Download className="h-4 w-4 mr-2" />
            Export list as CSV
          </Button>
        </div>

        {/* Mobile: Card List */}
        <div className="md:hidden space-y-3">
          {users?.map((user) => {
            const effectiveColor = getEffectiveColor(user.color_admin, user.color_auto);
            return (
              <Card key={user.user_id} className="p-4">
                <div className="flex items-start gap-3 mb-3">
                  <Checkbox
                    checked={selectedUserIds.has(user.user_id)}
                    onCheckedChange={(checked) => handleSelectUser(user.user_id, !!checked)}
                  />
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={user.profile_image || undefined} />
                    <AvatarFallback>
                      {user.name?.substring(0, 2).toUpperCase() || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">
                      {user.name || 'Unnamed User'}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {user.email}
                    </div>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <div>
                    <div className="text-xs text-muted-foreground">Color</div>
                    <ColorChip color={effectiveColor} showLabel={true} />
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Intent</div>
                    <span className={`text-xs ${INTENT_CONFIG[user.intent || 'none'].color}`}>
                      {INTENT_CONFIG[user.intent || 'none'].label}
                    </span>
                  </div>
                </div>
                
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => setSelectedUserId(user.user_id)}
                >
                  View Details
                </Button>
              </Card>
            );
          })}
        </div>

        {/* Desktop: Table */}
        <div className="hidden md:block">
          <div className="rounded-md border overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="h-12 px-4 text-left align-middle font-medium">
                    <Checkbox
                      checked={users?.length ? selectedUserIds.size === users.length : false}
                      onCheckedChange={handleSelectAll}
                    />
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium">
                    <Tooltip>
                      <TooltipTrigger asChild><span className="cursor-help">User</span></TooltipTrigger>
                      <TooltipContent className="text-xs">Name and email. Click "View Details" to open the full signal profile drawer.</TooltipContent>
                    </Tooltip>
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium">
                    <Tooltip>
                      <TooltipTrigger asChild><span className="cursor-help">Segment</span></TooltipTrigger>
                      <TooltipContent className="text-xs max-w-xs">Engagement segment from automatic scoring, or the one an admin set by hand.</TooltipContent>
                    </Tooltip>
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium">
                    <Tooltip>
                      <TooltipTrigger asChild><span className="cursor-help">Certified</span></TooltipTrigger>
                      <TooltipContent className="text-xs">Whether this member has passed a LANSA certification exam.</TooltipContent>
                    </Tooltip>
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium">
                    <Tooltip>
                      <TooltipTrigger asChild><span className="cursor-help">Intent</span></TooltipTrigger>
                      <TooltipContent className="text-xs max-w-xs">Admin-assigned journey stage for this user. Set manually to track where the user is in their Lansa journey (e.g. Exploring, Building, Ready).</TooltipContent>
                    </Tooltip>
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium">
                    <Tooltip>
                      <TooltipTrigger asChild><span className="cursor-help">Last Active</span></TooltipTrigger>
                      <TooltipContent className="text-xs max-w-xs">Date of the member's last tracked activity, or their last sign-in when nothing was tracked yet.</TooltipContent>
                    </Tooltip>
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users?.map((user) => {
                  const effectiveColor = getEffectiveColor(user.color_admin, user.color_auto);
                  return (
                    <tr key={user.user_id} className="border-b hover:bg-muted/30 transition-colors">
                      <td className="p-4">
                        <Checkbox
                          checked={selectedUserIds.has(user.user_id)}
                          onCheckedChange={(checked) => handleSelectUser(user.user_id, !!checked)}
                        />
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={user.profile_image || undefined} />
                            <AvatarFallback>
                              {user.name?.substring(0, 2).toUpperCase() || 'U'}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-medium">
                              {user.name || 'Unnamed User'}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {user.email} · {userTypeLabel(typeOf(user.user_id))}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1">
                          <ColorChip color={effectiveColor} showLabel={true} />
                          {user.color_admin && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="text-xs text-muted-foreground cursor-help">(override)</span>
                              </TooltipTrigger>
                              <TooltipContent className="text-xs">Admin-set override. Auto-scoring will not change this until the override is cleared.</TooltipContent>
                            </Tooltip>
                          )}
                        </div>
                      </td>
                      <td className="p-4">
                        <span className={`text-sm font-medium ${
                          isCertified(user) ? 'text-[hsl(var(--lansa-lagoon-ink))]' : 'text-muted-foreground'
                        }`}>
                          {isCertified(user) ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={`text-sm ${INTENT_CONFIG[user.intent || 'none'].color}`}>
                          {INTENT_CONFIG[user.intent || 'none'].label}
                        </span>
                      </td>
                      <td className="p-4">
                        {(() => {
                          const tracked = user.last_active_at;
                          const signIn = authDataMap.get(user.user_id);
                          const best = tracked ?? signIn ?? null;
                          const isFromSignIn = !tracked && !!signIn;
                          return best ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className={`text-sm cursor-help ${isFromSignIn ? 'text-muted-foreground/70 italic' : 'text-muted-foreground'}`}>
                                  {new Date(best).toLocaleDateString()}
                                </span>
                              </TooltipTrigger>
                              <TooltipContent className="text-xs max-w-xs">
                                {isFromSignIn
                                  ? 'Last sign-in (no tracked activity yet)'
                                  : 'Last tracked activity in the app'
                                }
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            <span className="text-sm text-muted-foreground/50">Never</span>
                          );
                        })()}
                      </td>
                      <td className="p-4">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedUserId(user.user_id)}
                        >
                          View Details
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bulk Actions Toolbar */}
        <BulkActionsToolbar
          selectedCount={selectedUserIds.size}
          onClearSelection={() => setSelectedUserIds(new Set())}
          onExportSelected={handleExportSelected}
          onAssignColor={handleAssignColor}
          onAssignIntent={handleAssignIntent}
          onDeleteSelected={handleDeleteSelected}
        />

        {/* User Details Drawer */}
        {selectedUserId && (
          <UserDrawer
            userId={selectedUserId}
            open={!!selectedUserId}
            onClose={() => setSelectedUserId(null)}
            onUpdate={refetch}
          />
        )}

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirm Deletion</AlertDialogTitle>
              <AlertDialogDescription>
                Delete the profile of {selectedUserIds.size} member(s)? This cannot be undone. It removes their profile; their sign-in account stays, so they can sign in and set up again.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={confirmDelete}>
                Delete profiles
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </TooltipProvider>
  );
}
