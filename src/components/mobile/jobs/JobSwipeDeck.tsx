import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useTransform } from "framer-motion";
import type { PanInfo } from "framer-motion";
import { toast } from "sonner";
import { RotateCcw, Sparkles } from "lucide-react";
import { JobListing } from "@/services/jobFeedService";
import { savedJobsService } from "@/services/savedJobsService";
import { prefetchJobAISummary } from "@/hooks/useJobAISummary";
import { JobSwipeCard } from "./JobSwipeCard";
import { restoreJobToDeck, type JobSwipeDirection } from "./jobSwipeDeckModel";
import { SwipeActionBar } from "./SwipeActionBar";
import { Button } from "@/components/ui/button";

interface JobSwipeDeckProps {
  jobs: JobListing[];
  swiperId: string;
  onOpenDetails: (job: JobListing) => void;
  onExhausted?: () => void;
  onRefresh?: () => void;
  onJobSwiped?: (jobId: string, direction: JobSwipeDirection) => void;
  onJobUndone?: (jobId: string, direction: JobSwipeDirection) => void;
}

interface LastJobAction {
  job: JobListing;
  direction: JobSwipeDirection;
}

export function JobSwipeDeck({
  jobs,
  swiperId,
  onOpenDetails,
  onExhausted,
  onRefresh,
  onJobSwiped,
  onJobUndone,
}: JobSwipeDeckProps) {
  const [deck, setDeck] = useState<JobListing[]>(jobs);
  const [exitDir, setExitDir] = useState<0 | 1 | -1>(0);
  const [isSettling, setIsSettling] = useState(false);
  const [isUndoing, setIsUndoing] = useState(false);
  const [lastAction, setLastAction] = useState<LastJobAction | null>(null);
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 0, 220], [-14, 0, 14]);
  const animating = useRef(false);
  const latestJobs = useRef(jobs);
  const dismissedIds = useRef(new Set<string>());
  const pendingWrites = useRef(new Map<string, Promise<void>>());

  const current = deck[0];
  const upcoming = useMemo(() => deck.slice(1, 3), [deck]);

  useEffect(() => {
    latestJobs.current = jobs;
    if (animating.current) return;
    setDeck(jobs.filter((job) => !dismissedIds.current.has(job.id)));
  }, [jobs]);

  // Prefetch summaries for next cards
  useEffect(() => {
    upcoming.forEach((j) => prefetchJobAISummary(j.id));
    if (current) prefetchJobAISummary(current.id);
  }, [current, upcoming]);

  useEffect(() => {
    if (deck.length === 0 && jobs.length > 0) onExhausted?.();
  }, [deck.length, jobs.length, onExhausted]);

  const reconcileDeck = () => {
    setDeck(latestJobs.current.filter((job) => !dismissedIds.current.has(job.id)));
  };

  const commit = (direction: JobSwipeDirection) => {
    const swipedJob = current;
    if (!swipedJob || animating.current) return;
    animating.current = true;
    setIsSettling(true);
    setExitDir(direction === 'right' ? 1 : -1);
    setLastAction({ job: swipedJob, direction });

    dismissedIds.current.add(swipedJob.id);
    setDeck((prev) => prev.filter((job) => job.id !== swipedJob.id));
    window.setTimeout(() => {
      x.set(0);
      reconcileDeck();
      setExitDir(0);
      animating.current = false;
      setIsSettling(false);
    }, 220);

    const request = savedJobsService.recordJobSwipe({ swiperId, job: swipedJob, direction });
    pendingWrites.current.set(swipedJob.id, request);
    request
      .then(() => {
        onJobSwiped?.(swipedJob.id, direction);
        if (direction === 'right') toast.success("Saved to your Interested list");
      })
      .catch(() => {
        dismissedIds.current.delete(swipedJob.id);
        setLastAction((action) => action?.job.id === swipedJob.id ? null : action);
        if (!animating.current) reconcileDeck();
        toast.error("Couldn't record swipe; the vacancy is back");
      })
      .finally(() => {
        pendingWrites.current.delete(swipedJob.id);
      });
  };

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (animating.current) return;
    const dx = info.offset.x;
    const vx = info.velocity.x;
    const threshold = 110;
    if (dx > threshold || vx > 700) commit('right');
    else if (dx < -threshold || vx < -700) commit('left');
  };

  const handleUndo = async () => {
    const action = lastAction;
    if (!action || animating.current) return;
    animating.current = true;
    setIsUndoing(true);
    try {
      // If the card was just swiped, finish its write before removing that exact row.
      await pendingWrites.current.get(action.job.id);
      await savedJobsService.undoJobSwipe(swiperId, action.job.id);
      dismissedIds.current.delete(action.job.id);
      x.set(0);
      setExitDir(0);
      setDeck((prev) => restoreJobToDeck(prev, action.job));
      setLastAction(null);
      onJobUndone?.(action.job.id, action.direction);
      toast.success(`"${action.job.title}" is back in your deck`);
    } catch {
      toast.error("Couldn't undo that swipe");
    } finally {
      animating.current = false;
      setIsUndoing(false);
    }
  };

  // Keyboard a11y
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') commit('left');
      else if (e.key === 'ArrowRight') commit('right');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  if (!jobs.length && !lastAction) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-16 px-6">
        <Sparkles className="w-8 h-8 text-primary mb-3" />
        <p className="text-base text-foreground">No opportunities to show right now</p>
        <p className="text-sm text-muted-foreground mt-1 max-w-xs">
          Adjust your filters or check back later; new roles are added regularly.
        </p>
        {onRefresh && (
          <Button variant="outline" className="mt-4" onClick={onRefresh}>Refresh</Button>
        )}
      </div>
    );
  }

  if (!current) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-16 px-6">
        <p className="text-base text-foreground">You're all caught up</p>
        <p className="text-sm text-muted-foreground mt-1 max-w-xs">
          You've reviewed every match. Check Saved & applied, or go through the ones you skipped again.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {lastAction && (
            <Button variant="outline" onClick={handleUndo} disabled={isUndoing || isSettling}>
              <RotateCcw className="mr-2 h-4 w-4" />
              {isUndoing ? "Restoring…" : "Undo last swipe"}
            </Button>
          )}
          {onRefresh && <Button variant="outline" onClick={onRefresh}>See skipped jobs again</Button>}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full flex-1 min-h-0 flex flex-col items-center">
      {/* Deck, fills available height so action bar stays pinned without scrolling */}
      <div
        className="relative w-full max-w-[420px] mx-auto flex-1 min-h-0"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {/* Background cards (peek) */}
        {upcoming.map((j, i) => {
          const depth = i + 1;
          const scale = 1 - depth * 0.04;
          const translateY = depth * 10;
          return (
            <div
              key={j.id}
              className="absolute inset-0"
              style={{
                transform: `translateY(${translateY}px) scale(${scale})`,
                zIndex: 10 - depth,
                opacity: 1 - depth * 0.15,
              }}
            >
              <JobSwipeCard job={j} depth={depth} />
            </div>
          );
        })}

        {/* Active card */}
        <AnimatePresence>
          <motion.div
            key={current.id}
            className="absolute inset-0"
            style={{ x, rotate, zIndex: 20, touchAction: 'pan-y' }}
            drag={isSettling || isUndoing ? false : "x"}
            dragElastic={0.6}
            dragConstraints={{ left: 0, right: 0 }}
            onDragEnd={handleDragEnd}
            initial={{ scale: 0.96, opacity: 0, y: 8 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{
              x: exitDir === 1 ? 600 : exitDir === -1 ? -600 : 0,
              opacity: 0,
              transition: { duration: 0.22 },
            }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
            <JobSwipeCard
              job={current}
              x={x}
              isTop
              depth={0}
              onTap={() => onOpenDetails(current)}
            />
          </motion.div>
        </AnimatePresence>
      </div>

      <SwipeActionBar
        onPass={() => commit('left')}
        onInterested={() => commit('right')}
        onUndo={handleUndo}
        canUndo={Boolean(lastAction)}
        onDetails={() => onOpenDetails(current)}
        disabled={isSettling || isUndoing}
      />
    </div>
  );
}
