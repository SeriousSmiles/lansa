import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth, useUnifiedAuth } from "@/contexts/UnifiedAuthProvider";
import { supabase } from "@/integrations/supabase/client";
import { useProfileCompletion } from "@/hooks/useProfileCompletion";
import { useSeekerHomeStats } from "@/hooks/useSeekerHomeStats";
import { buildJourney, type SeekerStats } from "../seekerHomeModel";
import { fetchCertSectors } from "@/services/certSealService";
import { CertSeals } from "@/components/common/CertSeals";
import { sealsFor } from "@/components/common/certSealModel";
import { AICareerPlanCard } from "@/components/dashboard/overview/AICareerPlanCard";
import { ListingActivationCard } from "@/components/dashboard/overview/ListingActivationCard";
import { WhoIsInterestedSection } from "@/components/dashboard/WhoIsInterestedSection";
import { useDashboardPanel } from "../useDashboardPanel";

interface PortalDistrictsProps {
  autoOpenCareer?: boolean;
}

const EMPTY: SeekerStats = { applications: null, saved: null, connections: null, eventsAttended: null };
const show = (n: number | null | undefined) => (n === null || n === undefined ? "–" : n);

/** Desktop "Your progress": the same five-milestone journey as the phone Home, real counts, and what employers did. */
export function PortalDistricts({ autoOpenCareer }: PortalDistrictsProps) {
  const { user } = useAuth();
  const { lansaCertified, verified, loading: authLoading } = useUnifiedAuth();
  const { openPanel } = useDashboardPanel();
  const navigate = useNavigate();
  const completion = useProfileCompletion(user?.id);
  const { data: stats = EMPTY } = useSeekerHomeStats(user?.id);
  const certified: boolean | null = authLoading ? null : Boolean(lansaCertified && verified);

  // What employers did with this profile, plus visibility and passed exams. A failed read shows "–", never 0.
  const { data: signal } = useQuery({
    queryKey: ["seeker-home-stats", user?.id, "employer-signals"],
    enabled: Boolean(user?.id),
    staleTime: 60_000,
    queryFn: async () => {
      const uid = user!.id;
      const [likes, matches, profile, sectors] = await Promise.all([
        supabase.from("swipes").select("id", { count: "exact", head: true }).eq("target_user_id", uid).eq("direction", "right"),
        supabase.from("matches").select("id", { count: "exact", head: true }).or(`user_a.eq.${uid},user_b.eq.${uid}`),
        supabase.from("user_profiles").select("visible_to_employers").eq("user_id", uid).maybeSingle(),
        fetchCertSectors([uid]).then((m) => m.get(uid) ?? []).catch(() => [] as string[]),
      ]);
      return {
        likes: likes.error ? null : likes.count ?? 0,
        matches: matches.error ? null : matches.count ?? 0,
        visible: profile.error ? null : Boolean(profile.data?.visible_to_employers),
        sectors,
      };
    },
  });

  const journey = buildJourney({ score: completion.loading ? null : completion.score, certified, stats });
  const next = journey.steps.find((s) => !s.done);
  const seals = sealsFor(certified === true, signal?.sectors ?? []);
  const live = signal?.visible === true && certified === true;
  const R = 34, C = 2 * Math.PI * R;

  const tiles = [
    { tone: "blue", label: "Employers interested", value: show(signal?.likes), hint: "Liked your profile" },
    { tone: "coral", label: "Matches", value: show(signal?.matches), hint: "Interest on both sides" },
    { tone: "mango", label: "Applications", value: show(stats.applications), hint: "Jobs you applied to" },
    { tone: "lagoon", label: "Connections", value: show(stats.connections), hint: "People met at events" },
  ];

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="dashboard-section-title text-lg font-bold">Your progress</h2>
        <Button variant="ghost" size="sm" onClick={() => openPanel("insights")}>View insights<ArrowUpRight className="ml-1 h-4 w-4" /></Button>
      </div>

      <div className="pg-card">
        <div className="pg-head">
          <div className="pg-ring" role="img" aria-label={`${journey.done} of ${journey.steps.length} milestones done`}>
            <svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true">
              <circle cx="40" cy="40" r={R} className="pg-ring-track" />
              <circle cx="40" cy="40" r={R} className="pg-ring-fill" strokeDasharray={C} strokeDashoffset={C * (1 - journey.percent / 100)} transform="rotate(-90 40 40)" />
            </svg>
            <span><b>{journey.done}</b>/{journey.steps.length}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="pg-eyebrow">Your LANSA journey</p>
            <h3 className="pg-title">{next ? <>Next: <strong>{next.label}</strong></> : <>Every milestone <strong>done.</strong></>}</h3>
            <p className="pg-sub">{next ? `${journey.done} of ${journey.steps.length} milestones reached. Each one makes you easier to find and easier to hire.` : "You have done it all. Keep applying and keep meeting people."}</p>
          </div>
          {next && <Button variant="primary" className="shrink-0 self-start sm:self-center" onClick={() => navigate(next.route)}>Continue<ArrowRight className="h-4 w-4" /></Button>}
        </div>
        <ol className="pg-steps">
          {journey.steps.map((s, i) => (
            <li key={s.id}>
              <button type="button" className="pg-step" data-state={s.done ? "done" : s.id === next?.id ? "next" : "later"} onClick={() => navigate(s.route)}>
                <span className="pg-step-dot" aria-hidden="true">{s.done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}</span>
                <span className="pg-step-label">{s.label}</span>
                <span className="sr-only">{s.done ? " (done)" : s.id === next?.id ? " (next)" : ""}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {tiles.map((t) => (
          <div key={t.label} className="dash-tint pg-tile" data-tone={t.tone}>
            <p className="pg-tile-value">{t.value}</p>
            <p className="pg-tile-label">{t.label}</p>
            <p className="pg-tile-hint">{t.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <button type="button" className="pg-status" onClick={() => navigate("/profile")}>
          <span className="pg-live" data-on={live ? "true" : "false"} aria-hidden="true" />
          <span className="min-w-0 flex-1"><span className="pg-status-label">Employer visibility</span><span className="pg-status-value">{signal === undefined || certified === null ? "Checking…" : live ? "Your profile is live for employers" : signal.visible ? "Turns live once you are certified" : "Not visible to employers yet"}</span></span>
          <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground" />
        </button>
        <button type="button" className="pg-status" onClick={() => navigate("/certification")}>
          {seals.length > 0 ? <CertSeals seals={seals} size={26} /> : <span className="pg-live" data-on="false" aria-hidden="true" />}
          <span className="min-w-0 flex-1"><span className="pg-status-label">Certification</span><span className="pg-status-value">{certified === null ? "Checking…" : certified ? (seals.length > 1 ? `${seals.length} exams passed` : "Certified and verified") : "Free right now. Pass one exam to be discovered"}</span></span>
          <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground" />
        </button>
      </div>

      {signal?.visible === false && <ListingActivationCard />}
      <WhoIsInterestedSection />
      <AICareerPlanCard autoOpen={autoOpenCareer} />
    </section>
  );
}
