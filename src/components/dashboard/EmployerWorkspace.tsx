import { HostedEventsCard } from '@/components/events/HostedEventsCard';
import { ArrowUpRight, FileText, Search, Users } from "lucide-react";
import { DashboardActionBand } from "./DashboardActionBand";
import { PortalMessagesCard } from "./portal/messages/PortalMessagesCard";
import { LansaIcon, type LansaIconName } from "@/components/common/LansaIcon";

interface EmployerWorkspaceProps {
  stats: { activeJobs: number; totalApplications: number; candidatesViewed: number };
  loading?: boolean;
  onPostJob: () => void;
  onBrowseCandidates: () => void;
  onManageJobs: () => void;
  onViewAnalytics?: () => void;
  onViewPlan?: () => void;
  onSettings?: () => void;
  onOpen?: (path: string) => void;
  children?: React.ReactNode;
}

type Shortcut = { label: string; detail: string; icon: LansaIconName; action?: () => void };
const TONES = ["blue", "lagoon", "mango", "coral"] as const;

function ShortcutCard({ item, tone }: { item: Shortcut; tone: string }) {
  return (
    <button type="button" onClick={item.action} data-tone={tone} className="dash-tint ew-short">
      <span className="dash-tint-icon ew-short-icon"><LansaIcon name={item.icon} size={22} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-bold text-foreground">{item.label}</span>
        <span className="mt-1 block text-xs text-muted-foreground">{item.detail}</span>
      </span>
      <ArrowUpRight className="dash-tint-text h-4 w-4 shrink-0" />
    </button>
  );
}

export function EmployerWorkspace({ stats, loading, onPostJob, onBrowseCandidates, onManageJobs, onViewAnalytics, onViewPlan, onSettings, onOpen, children }: EmployerWorkspaceProps) {
  const hasApplications = stats.totalApplications > 0;
  const hasJobs = stats.activeJobs > 0;
  const tiles = [
    { label: "Open jobs", hint: "Roles accepting applications", value: stats.activeJobs, tone: "mango", action: onManageJobs },
    { label: "Applications", hint: "People who applied to your roles", value: stats.totalApplications, tone: "blue", action: onManageJobs },
    { label: "Candidates reviewed", hint: "Certified profiles you looked at", value: stats.candidatesViewed, tone: "lagoon", action: onBrowseCandidates },
  ];
  const hiring: Shortcut[] = [
    { label: "Jobs & applications", detail: "Your open roles and the people who applied.", icon: "jobs", action: onManageJobs },
    { label: "Discover candidates", detail: "Real people. Certified skills. A stronger team.", icon: "discover", action: onBrowseCandidates },
    ...(onViewAnalytics ? [{ label: "Hiring insights", detail: "See how reviews, matches and applications add up.", icon: "chart" as const, action: onViewAnalytics }] : []),
    ...(onViewPlan ? [{ label: "Plan", detail: "Your LANSA for Business options.", icon: "billing" as const, action: onViewPlan }] : []),
  ];
  const network: Shortcut[] = onOpen ? [
    { label: "Find events", detail: "Your passes and open events.", icon: "events", action: () => onOpen("/events") },
    { label: "My connections", detail: "People you met at events.", icon: "connections", action: () => onOpen("/connections") },
    { label: "Organize events", detail: "Edit event pages, see guests and check people in.", icon: "card", action: () => onOpen("/organizer/events") },
  ] : [];

  return (
    <div className="w-full min-w-0 space-y-8">
      <DashboardActionBand
        label="Your next step"
        title={hasApplications ? "Your next hire could be here" : hasJobs ? "Meet the people behind the profiles" : "Make room for your next great hire"}
        description={hasApplications ? "Open your job listings to review applications and continue the conversation." : hasJobs ? "Discover certified professionals and find the right fit for your team." : "Start with an open role. Give people a clear picture of the opportunity."}
        actionLabel={hasApplications ? "Review applications" : hasJobs ? "Browse candidates" : "Post a job"}
        onAction={hasApplications ? onManageJobs : hasJobs ? onBrowseCandidates : onPostJob}
        icon={hasApplications ? Users : hasJobs ? Search : FileText}
        loading={loading}
      />

      <section aria-label="Hiring overview" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {tiles.map((t) => (
          <button key={t.label} type="button" onClick={t.action} data-tone={t.tone} className="dash-tint pg-tile ew-stat text-left">
            <p className="pg-tile-value">{loading ? "–" : t.value}</p>
            <p className="pg-tile-label">{t.label}</p>
            <p className="pg-tile-hint">{t.hint}</p>
          </button>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
        <div className="min-w-0 space-y-8 xl:col-span-7">
          <section>
            <h2 className="ew-section">Your hiring workspace</h2>
            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              {hiring.map((item, i) => <ShortcutCard key={item.label} item={item} tone={TONES[i % TONES.length]} />)}
            </div>
          </section>
          <HostedEventsCard max={3} />
          {network.length > 0 && (
            <section>
              <h2 className="ew-section">Events & network</h2>
              <div className="ee-group">
                {network.map((item) => (
                  <button key={item.label} type="button" className="ee-row" onClick={item.action}>
                    <span className="ee-row-icon"><LansaIcon name={item.icon} size={20} /></span>
                    <span className="ee-row-text"><span className="ee-row-label">{item.label}</span><span className="ee-row-detail">{item.detail}</span></span>
                    <LansaIcon name="chevron" size={18} className="text-muted-foreground" />
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
        <aside className="min-w-0 space-y-8 xl:col-span-5">
          <PortalMessagesCard navigation="route" audience="employer" />
          {children}
          {onSettings && (
            <button type="button" className="ew-quiet" onClick={onSettings}><LansaIcon name="company" size={18} />Company settings</button>
          )}
        </aside>
      </div>
    </div>
  );
}
