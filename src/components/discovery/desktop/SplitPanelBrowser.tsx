import { useEffect } from 'react';
import { DiscoveryProfile } from '@/services/discoveryService';
import { SwipeDirection } from '@/services/swipeService';
import { LeftPanel } from './LeftPanel';
import { RightPanel } from './RightPanel';
import { ActionButtonBar } from './ActionButtonBar';
import { useCandidateNavigation } from '@/hooks/useCandidateNavigation';
import { IllustratedEmpty } from '@/components/common/Illustration';
import { LansaIcon } from '@/components/common/LansaIcon';

interface SplitPanelBrowserProps {
  profiles: DiscoveryProfile[];
  onSwipe: (profile: DiscoveryProfile, direction: SwipeDirection) => void;
  onEndReached: () => void;
  isLoading: boolean;
  matchCount?: number;
  swipeCount?: number;
}

export function SplitPanelBrowser({
  profiles,
  onSwipe,
  onEndReached,
  isLoading,
  matchCount = 0,
  swipeCount = 0,
}: SplitPanelBrowserProps) {
  const {
    currentProfile,
    currentIndex,
    totalProfiles,
    isAnimating,
    advanceToNext,
    setIsAnimating
  } = useCandidateNavigation(profiles);

  useEffect(() => {
    if (currentIndex >= totalProfiles - 3 && !isLoading) {
      onEndReached();
    }
  }, [currentIndex, totalProfiles, isLoading, onEndReached]);

  const handleAction = async (direction: SwipeDirection) => {
    if (!currentProfile || isAnimating) return;
    setIsAnimating(true);
    await onSwipe(currentProfile, direction);
    advanceToNext();
    setTimeout(() => setIsAnimating(false), 100);
  };

  const hasReachedEnd = currentIndex >= totalProfiles && totalProfiles > 0;
  const progress = totalProfiles > 0 ? ((currentIndex + 1) / totalProfiles) * 100 : 0;

  if (!currentProfile && !isLoading) {
    return (
      <IllustratedEmpty art="hiring" title="You're all caught up" body="New certified professionals will appear here as they join LANSA." className="cd-empty" />
    );
  }

  return (
    <div className="cd-browser" aria-busy={isLoading || isAnimating}>
      <div className="cd-toolbar">
        <div><LansaIcon name="discover" size={20} /><span><strong>{currentProfile ? currentIndex + 1 : 0}</strong> of {totalProfiles} candidates</span></div>
        <div className="cd-toolbar-stats"><span><LansaIcon name="match" size={16} />{matchCount} matches</span><span>{swipeCount} reviewed today</span></div>
        <progress className="cd-progress" max={100} value={progress} aria-label="Candidate review progress" />
      </div>
      {isLoading && !currentProfile ? <div className="cd-skeleton" role="status"><span>Loading certified candidates…</span></div> :
        <div className="cd-panels">
          <div key={`left-${currentProfile?.user_id}`} className="cd-left">{currentProfile && <LeftPanel profile={currentProfile} />}</div>
          <div key={`right-${currentProfile?.user_id}`} className="cd-right">{currentProfile && <RightPanel profile={currentProfile} />}</div>
        </div>
      }

      {/* End of list notice */}
      {hasReachedEnd && (
        <div className="shrink-0 text-center py-2.5 border-t border-border bg-muted/20">
          <p className="text-xs text-muted-foreground font-medium">
            You've reviewed all available candidates, check back soon
          </p>
        </div>
      )}

      {/* Action buttons */}
      <ActionButtonBar
        onAction={handleAction}
        disabled={isAnimating || isLoading || hasReachedEnd}
      />
    </div>
  );
}
