/** Seeker phone-home progress: turns real counts into a measurable career journey. */
export interface SeekerStats {
  applications: number | null;
  saved: number | null;
  connections: number | null;
  eventsAttended: number | null;
}

export interface JourneyStep { id: string; label: string; done: boolean; route: string }

export function buildJourney(input: { score: number | null; certified: boolean | null; stats: SeekerStats }): { steps: JourneyStep[]; done: number; percent: number } {
  const { score, certified, stats } = input;
  const steps: JourneyStep[] = [
    { id: "profile", label: "Complete your profile", done: (score ?? 0) >= 100, route: "/profile" },
    { id: "certified", label: "Get LANSA certified", done: certified === true, route: "/certification" },
    { id: "apply", label: "Apply to a job", done: (stats.applications ?? 0) > 0, route: "/jobs" },
    { id: "event", label: "Attend an event", done: (stats.eventsAttended ?? 0) > 0, route: "/events" },
    { id: "connect", label: "Make a connection", done: (stats.connections ?? 0) > 0, route: "/connections" },
  ];
  const done = steps.filter((s) => s.done).length;
  return { steps, done, percent: Math.round((done / steps.length) * 100) };
}

/** Collapsed header once the large title has scrolled away. */
export const COLLAPSE_AT = 48;
export function isCollapsed(scrollY: number): boolean { return scrollY > COLLAPSE_AT; }

export interface NextStep { id: string; title: string; description: string; action: string; route: string }

/**
 * One clear next step for new and returning seekers, in journey order.
 * Unknown counts (null) are never suggested as a gap, so a failed read never
 * sends someone backwards.
 */
export function nextStepFor(input: { score: number | null; certified: boolean | null; stats: SeekerStats; profileStep?: { label?: string; route?: string } | null }): NextStep {
  const { score, certified, stats, profileStep } = input;
  if (score !== null && score < 100) return { id: "profile", title: profileStep?.label || "Finish your profile", description: score < 50 ? "Start here: a complete profile is what employers see first." : `You're ${score}% there. A few details left before employers see your best side.`, action: score < 50 ? "Build my profile" : "Continue my profile", route: profileStep?.route || "/profile" };
  if (certified === false) return { id: "certified", title: "Get LANSA certified", description: "Certified profiles are the ones employers can discover. It's free for a limited time.", action: "Start certification", route: "/certification" };
  if (stats.applications === 0) return { id: "apply", title: "Apply to your first job", description: "Your profile is ready. Swipe through open roles and apply to the ones that fit.", action: "Explore jobs", route: "/jobs" };
  if (stats.eventsAttended === 0) return { id: "event", title: "Meet employers at an event", description: "Events are the fastest way to turn applications into real conversations.", action: "See events", route: "/events" };
  if (stats.connections === 0) return { id: "connect", title: "Make your first connection", description: "Scan someone's LANSA card at an event to save the contact on both sides.", action: "Open connections", route: "/connections" };
  return { id: "momentum", title: "Keep the momentum going", description: "Check your applications and look for new roles that move you forward.", action: "Open my jobs", route: "/jobs?tab=saved" };
}

/** New members get a welcome; anyone with progress gets a welcome back. */
export function greetingFor(score: number | null, journeyDone: number): string {
  return journeyDone === 0 && (score ?? 0) < 50 ? "Welcome to LANSA" : "Welcome back";
}
