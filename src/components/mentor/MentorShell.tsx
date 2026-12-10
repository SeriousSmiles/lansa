import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { LansaIcon } from "@/components/common/LansaIcon";
import { useAuth } from "@/contexts/UnifiedAuthProvider";
import { MENTOR_TABS, mentorTypeLabel, type ApprovalStatus, type MentorTab } from "@/lib/mentor/mentorModel";
import type { MentorTier } from "@/lib/pricing/pricingModel";
import { MentorAvatar, PlanPill, StatusPill } from "./mentorUi";
import lansaIcon from "@/assets/lansa-icon-brand.svg";
import { AdminAccessButton } from "@/components/common/AdminAccessButton";

type Props = {
  tab: MentorTab;
  onTab: (tab: MentorTab) => void;
  name: string;
  image?: string | null;
  mentorType?: string | null;
  tier: MentorTier;
  status: ApprovalStatus | null | undefined;
  action?: ReactNode;
  children: ReactNode;
};

/** One responsive mentor shell: left menu from desktop width, five bottom tabs on phones. */
export function MentorShell({ tab, onTab, name, image, mentorType, tier, status, action, children }: Props) {
  const { user, signOut } = useAuth();
  const current = MENTOR_TABS.find((t) => t.id === tab) ?? MENTOR_TABS[0];
  const teach = MENTOR_TABS.slice(0, 3);
  const account = MENTOR_TABS.slice(3);
  const item = (t: typeof MENTOR_TABS[number]) => (
    <li key={t.id}>
      <button type="button" className="mn-item" aria-current={tab === t.id ? "page" : undefined} onClick={() => onTab(t.id)}>
        <LansaIcon name={t.icon} size={20} className="shrink-0" /><span className="flex-1 truncate">{t.label}</span>
      </button>
    </li>
  );

  return (
    <div className="mentor-theme mn-shell">
      <aside className="mn-rail" aria-label="Mentor navigation">
        <div className="mn-rail-brand">
          <span className="mn-brand"><img src={lansaIcon} alt="" /><span>Lansa</span><span className="mn-studio">Mentor</span></span>
        </div>
        <div className="mn-me">
          <MentorAvatar name={name} image={image} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold">{name}</span>
            <span className="block truncate text-xs text-muted-foreground">{mentorTypeLabel(mentorType)}</span>
          </span>
        </div>
        <nav>
          <div><p className="mn-group">Teach</p><ul>{teach.map(item)}</ul></div>
          <div><p className="mn-group">Account</p><ul>{account.map(item)}</ul></div>
          <div>
            <p className="mn-group">LANSA</p>
            <ul><li><Link to="/content" className="mn-item"><LansaIcon name="learn" size={20} className="shrink-0" /><span className="flex-1 truncate">Member library</span></Link></li></ul>
          </div>
        </nav>
        <div className="mn-rail-foot">
          <p className="truncate px-3 text-xs text-muted-foreground">{user?.email}</p>
          <button type="button" className="mn-item" onClick={() => signOut()}><LansaIcon name="logout" size={20} className="shrink-0" /><span>Log out</span></button>
        </div>
      </aside>

      <div className="mn-main">
        <header className="ee-header">
          <span className="mn-brand flex-1"><img src={lansaIcon} alt="" /><span>Lansa</span><span className="mn-studio">Mentor</span></span>
          <AdminAccessButton iconOnly className="ee-icon-btn shrink-0 p-0" />
          <Link to="/content" className="ee-icon-btn" aria-label="Member library"><LansaIcon name="learn" size={22} /></Link>
          <button type="button" className="ee-icon-btn" aria-label="Log out" onClick={() => signOut()}><LansaIcon name="logout" size={22} /></button>
        </header>
        <main className="mn-page">
          <div className="mn-head">
            <div className="min-w-0">
              <p className="mn-eyebrow">Mentor studio</p>
              <h1 className="mn-h1">{current.title[0]} <em>{current.title[1]}</em></h1>
              <p className="mn-lede">{current.lede}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status={status} /><PlanPill tier={tier} />{action}
            </div>
          </div>
          {children}
        </main>
      </div>

      <nav className="mn-tabs" aria-label="Mentor sections">
        {MENTOR_TABS.map((t) => (
          <button key={t.id} type="button" className="mn-tab" aria-current={tab === t.id ? "page" : undefined} aria-label={t.label} onClick={() => onTab(t.id)}>
            <LansaIcon name={t.icon} size={22} /><span aria-hidden="true">{t.short}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
