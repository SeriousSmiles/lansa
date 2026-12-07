import { useState, useEffect, useRef } from "react";
import { SwipeDeck } from "@/components/discovery/SwipeDeck";
import { SplitPanelBrowser } from "@/components/discovery/desktop/SplitPanelBrowser";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Heart, X, Zap } from "lucide-react";
import { LansaIcon } from "@/components/common/LansaIcon";
import { EmployerPageHeader } from "./EmployerPageHeader";
import { discoveryService, DiscoveryProfile } from "@/services/discoveryService";
import { swipeService, SwipeDirection } from "@/services/swipeService";
import { matchService } from "@/services/matchService";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { useIsMobile } from "@/hooks/use-mobile";

export function CandidateBrowseTab() {
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const [profiles, setProfiles] = useState<DiscoveryProfile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [matchCount, setMatchCount] = useState(0);
  const [swipeCount, setSwipeCount] = useState(0);
  const swipedInSession = useRef<Set<string>>(new Set());


  useEffect(() => {
    if (user) {
      loadProfiles();
      loadStats();
    }
  }, [user]);

  const loadProfiles = async () => {
    if (!user) return;
    
    setIsLoading(true);
    try {
      const data = await discoveryService.getDiscoveryProfiles(
        user.id, 
        'employee', 
        {}, 
        20,
        true // certifiedOnly - show only Lansa certified candidates
      );
      setProfiles(data.filter(p => !swipedInSession.current.has(p.user_id)));
    } catch (error) {
      console.error('Error loading profiles:', error);
      toast.error('Failed to load candidate profiles');
    } finally {
      setIsLoading(false);
    }
  };

  const loadStats = async () => {
    if (!user) return;
    
    try {
      const matches = await matchService.getMatchesCount(user.id);
      setMatchCount(matches);
      
      // Get today's swipe count
      const swipeHistory = await swipeService.getSwipeHistory(user.id, 'employee');
      const today = new Date().toDateString();
      const todaySwipes = swipeHistory.filter(s => 
        new Date(s.created_at).toDateString() === today
      ).length;
      setSwipeCount(todaySwipes);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const handleSwipe = async (profile: DiscoveryProfile, direction: SwipeDirection) => {
    if (!user) return;

    // Track immediately in session before async DB call
    swipedInSession.current.add(profile.user_id);
    setProfiles(prev => prev.filter(p => p.user_id !== profile.user_id));

    try {
      const swipeData = {
        swiper_user_id: user.id,
        target_user_id: profile.user_id,
        direction,
        context: 'employee' as const
      };

      await swipeService.recordSwipe(swipeData);
      setSwipeCount(prev => prev + 1);

      // Note: In-app notifications are now handled server-side via DB trigger
      // (notify_candidate_on_swipe_trigger), no client-side notification needed here

      // Check for match if it was a right swipe
      if (direction === 'right') {
        const match = await swipeService.checkForMatch(
          user.id, 
          profile.user_id, 
          'employee'
        );
        
        if (match) {
          matchService.celebrateMatch();
          setMatchCount(prev => prev + 1);
        }
      }

      // Show feedback based on direction
      if (direction === 'right') {
        toast.success('Interest shown! The candidate will be notified if they match.');
      } else if (direction === 'nudge') {
        toast.success('Super interest sent! This candidate will see your priority interest.');
      }
    } catch (error) {
      console.error('Error handling swipe:', error);
      toast.error('Failed to record interest');
    }
  };

  // With certifiedOnly=true the pool is finite, no infinite scroll needed
  const handleEndReached = () => {
    return;
  };

  return (
    <div className="h-full overflow-hidden">
      <div className="h-full">
      <EmployerPageHeader
        eyebrow="Certified and verified professionals"
        title="Discover candidates"
        subtitle="Review one profile at a time. When the interest is mutual, you match."
        actions={
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2 px-4"><LansaIcon name="help" size={16} />How it works</Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="employer-theme h-auto max-h-[80vh] rounded-t-3xl">
              <SheetHeader><SheetTitle className="text-xl">How reviewing candidates works</SheetTitle></SheetHeader>
              <div className="mt-6 grid grid-cols-1 gap-3 pb-6 md:grid-cols-3">
                {[
                  { tone: "coral", icon: X, title: "Pass", text: "Not the right fit for now." },
                  { tone: "mango", icon: Zap, title: "Super interest", text: "A priority candidate. They see you are keen." },
                  { tone: "lagoon", icon: Heart, title: "Interested", text: "If they are interested too, you match and can chat." },
                ].map((h) => (
                  <div key={h.title} data-tone={h.tone} className="dash-tint pg-tile flex items-center gap-4">
                    <span className="dash-tint-icon grid h-12 w-12 shrink-0 place-items-center"><h.icon className="h-5 w-5" /></span>
                    <div><p className="font-bold text-foreground">{h.title}</p><p className="text-sm text-muted-foreground">{h.text}</p></div>
                  </div>
                ))}
              </div>
            </SheetContent>
          </Sheet>
        }
      />

      {/* Swipe Interface - Desktop shows split panel, Mobile shows swipe deck */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {isMobile ? (
          <div className="flex flex-col items-center justify-center h-full">
            <SwipeDeck
              profiles={profiles}
              onSwipe={handleSwipe}
              onEndReached={handleEndReached}
              isLoading={isLoading}
            />
          </div>
        ) : (
          <SplitPanelBrowser
            profiles={profiles}
            onSwipe={handleSwipe}
            onEndReached={handleEndReached}
            isLoading={isLoading}
            matchCount={matchCount}
            swipeCount={swipeCount}
          />
        )}
      </div>

      </div>
    </div>
  );
}