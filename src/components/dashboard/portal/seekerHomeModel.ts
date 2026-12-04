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
