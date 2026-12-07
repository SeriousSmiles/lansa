import { TrendingUp, Users, FileText, Target, Handshake, ClipboardList } from "lucide-react";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "@/contexts/OrganizationContext";
import { supabase } from "@/integrations/supabase/client";

interface AnalyticsData {
  totalJobs: number;
  activeJobs: number;
  candidatesViewed: number;
  rightSwipes: number;
  mutualMatches: number;
  applicationsReceived: number;
  matchRate: string;
}

export function EmployerAnalyticsTab() {
  const [analytics, setAnalytics] = useState<AnalyticsData>({
    totalJobs: 0,
    activeJobs: 0,
    candidatesViewed: 0,
    rightSwipes: 0,
    mutualMatches: 0,
    applicationsReceived: 0,
    matchRate: "0%"
  });
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();
  const { activeOrganization } = useOrganization();

  useEffect(() => {
    async function loadAnalytics() {
      if (!user?.id || !activeOrganization?.id) return;

      try {
        // Job stats via job_listings_v2 + organization_id
        const [
          { count: totalJobCount },
          { count: activeJobCount },
          { count: totalSwipeCount },
          { count: rightSwipeCount },
          { count: matchCount },
          { count: appCount },
        ] = await Promise.all([
          supabase
            .from('job_listings_v2')
            .select('*', { count: 'exact', head: true })
            .eq('organization_id', activeOrganization.id),
          supabase
            .from('job_listings_v2')
            .select('*', { count: 'exact', head: true })
            .eq('organization_id', activeOrganization.id)
            .eq('is_active', true),
          supabase
            .from('swipes')
            .select('*', { count: 'exact', head: true })
            .eq('swiper_user_id', user.id)
            .eq('context', 'employee'),
          supabase
            .from('swipes')
            .select('*', { count: 'exact', head: true })
            .eq('swiper_user_id', user.id)
            .eq('context', 'employee')
            .eq('direction', 'right'),
          supabase
            .from('matches')
            .select('*', { count: 'exact', head: true })
            .or(`user_a.eq.${user.id},user_b.eq.${user.id}`)
            .eq('context', 'employee'),
          supabase
            .from('job_applications_v2')
            .select('*', { count: 'exact', head: true })
            .eq('organization_id', activeOrganization.id),
        ]);

        const total = totalSwipeCount || 0;
        const matches = matchCount || 0;
        const matchRate = total > 0 ? Math.round((matches / total) * 100) : 0;

        setAnalytics({
          totalJobs: totalJobCount || 0,
          activeJobs: activeJobCount || 0,
          candidatesViewed: total,
          rightSwipes: rightSwipeCount || 0,
          mutualMatches: matches,
          applicationsReceived: appCount || 0,
          matchRate: `${matchRate}%`,
        });
      } catch (error) {
        console.error('Error loading analytics:', error);
      } finally {
        setIsLoading(false);
      }
    }

    loadAnalytics();
  }, [user?.id, activeOrganization?.id]);

  const analyticsCards = [
    {
      title: "Jobs posted",
      value: analytics.totalJobs.toString(),
      icon: FileText,
      description: "Every role you have posted"
    },
    {
      title: "Open jobs",
      value: analytics.activeJobs.toString(),
      icon: Target,
      description: "Accepting applications now"
    },
    {
      title: "Candidates reviewed",
      value: analytics.candidatesViewed.toString(),
      icon: Users,
      description: "Profiles you looked at"
    },
    {
      title: "Interest sent",
      value: analytics.rightSwipes.toString(),
      icon: Handshake,
      description: "Candidates you said yes to"
    },
    {
      title: "Mutual matches",
      value: analytics.mutualMatches.toString(),
      icon: TrendingUp,
      description: "Interested in each other"
    },
    {
      title: "Applications received",
      value: analytics.applicationsReceived.toString(),
      icon: ClipboardList,
      description: "People who applied to your roles"
    },
  ];

  const tones = ["blue", "mango", "lagoon", "coral"];
  const funnel = [
    { label: "Jobs posted", value: analytics.totalJobs },
    { label: "Candidates reviewed", value: analytics.candidatesViewed },
    { label: "Interest sent", value: analytics.rightSwipes },
    { label: "Mutual matches", value: analytics.mutualMatches },
    { label: "Applications received", value: analytics.applicationsReceived },
  ];
  const peak = Math.max(1, ...funnel.map((f) => f.value));

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading insights">
        {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="h-32 animate-pulse rounded-[22px] bg-muted" />)}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {analyticsCards.map((card, index) => (
          <div key={card.title} data-tone={tones[index % tones.length]} className="dash-tint pg-tile ew-stat">
            <div className="flex items-start justify-between gap-3">
              <p className="pg-tile-value">{card.value}</p>
              <span className="dash-tint-icon grid h-10 w-10 place-items-center"><card.icon className="h-5 w-5" /></span>
            </div>
            <p className="pg-tile-label">{card.title}</p>
            <p className="pg-tile-hint">{card.description}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
        <section className="min-w-0 xl:col-span-7">
          <h2 className="ew-section">Hiring funnel</h2>
          <div className="ee-group space-y-4 p-5">
            {funnel.map((row) => (
              <div key={row.label}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-semibold text-foreground">{row.label}</span>
                  <span className="font-bold tabular-nums text-foreground">{row.value}</span>
                </div>
                <div className="ew-bar"><span style={{ width: `${Math.round((row.value / peak) * 100)}%` }} /></div>
              </div>
            ))}
          </div>
        </section>

        <section className="min-w-0 xl:col-span-5">
          <h2 className="ew-section">What this means</h2>
          <ul className="ee-group divide-y divide-border/60 text-sm text-muted-foreground">
            <li className="p-4">Your match rate is <span className="font-semibold text-foreground">{analytics.matchRate}</span>: mutual matches out of all candidates you reviewed.</li>
            <li className="p-4">You reviewed <span className="font-semibold text-foreground">{analytics.candidatesViewed}</span> candidate profile{analytics.candidatesViewed !== 1 ? 's' : ''} and showed interest in <span className="font-semibold text-foreground">{analytics.rightSwipes}</span>.</li>
            <li className="p-4"><span className="font-semibold text-foreground">{analytics.mutualMatches}</span> candidate{analytics.mutualMatches !== 1 ? 's were' : ' was'} interested back.</li>
            <li className="p-4"><span className="font-semibold text-foreground">{analytics.activeJobs}</span> job{analytics.activeJobs !== 1 ? 's are' : ' is'} open for applications now.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
