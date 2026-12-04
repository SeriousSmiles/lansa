import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchConnections } from "@/lib/events/eventService";
import type { SeekerStats } from "@/components/dashboard/portal/seekerHomeModel";

async function count(q: PromiseLike<{ count: number | null; error: unknown }>): Promise<number | null> {
  try { const { count: c, error } = await q; return error ? null : c ?? 0; } catch { return null; }
}

/** Real seeker progress counts; each failed read shows as unknown, never as zero. */
export function useSeekerHomeStats(userId?: string) {
  return useQuery<SeekerStats>({
    queryKey: ["seeker-home-stats", userId],
    enabled: Boolean(userId),
    staleTime: 60_000,
    queryFn: async () => {
      const [applications, saved, eventsAttended, connections] = await Promise.all([
        count(supabase.from("job_applications_v2").select("id", { count: "exact", head: true }).eq("applicant_user_id", userId!).neq("status", "withdrawn")),
        count(supabase.from("swipes").select("id", { count: "exact", head: true }).eq("swiper_user_id", userId!).eq("context", "job" as any).eq("direction", "right")),
        count(supabase.from("event_registrations").select("id", { count: "exact", head: true }).eq("user_id", userId!).not("checked_in_at", "is", null)),
        fetchConnections().then((c) => c.length).catch(() => null),
      ]);
      return { applications, saved, eventsAttended, connections };
    },
  });
}
