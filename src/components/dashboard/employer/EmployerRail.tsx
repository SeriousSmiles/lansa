import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { LansaIcon, type LansaIconName } from "@/components/common/LansaIcon";
import { useAuth } from "@/contexts/UnifiedAuthProvider";
import { useOrganization } from "@/contexts/OrganizationContext";
import { useUnreadChatCount } from "@/hooks/useUnreadChatCount";
import { resolveEmployerDesktopTab, type EmployerDesktopTab } from "./employerDesktopNav";
import lansaIcon from "@/assets/lansa-icon-brand.svg";

const KEY = "lansa.employerRail.collapsed";

type Item = { label: string; icon: LansaIconName; to: string; tab?: EmployerDesktopTab; match?: string; badge?: number };

/** Left navigation for employers from tablet width up; every employer destination lives here once. */
export function EmployerRail() {
  const { user, signOut } = useAuth();
  const { activeOrganization } = useOrganization();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const unread = useUnreadChatCount();
  const [pref, setPref] = useState(() => typeof window !== "undefined" && localStorage.getItem(KEY) === "1");
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.innerWidth < 1100);

  useEffect(() => {
    const mql = window.matchMedia("(max-width: 1099px)");
    const on = () => setNarrow(mql.matches);
    on();
    mql.addEventListener("change", on);
    return () => mql.removeEventListener("change", on);
  }, []);

  const collapsed = narrow || pref;
  const toggle = () => setPref((v) => { localStorage.setItem(KEY, v ? "0" : "1"); return !v; });
  const tab = resolveEmployerDesktopTab(new URLSearchParams(search));

  const groups: Array<{ label: string; items: Item[] }> = [
    { label: "Hiring", items: [
      { label: "Home", icon: "home", to: "/employer-dashboard", tab: "overview" },
      { label: "Discover candidates", icon: "discover", to: "/browse-candidates", match: "/browse-candidates" },
      { label: "Jobs & applications", icon: "jobs", to: "/employer-dashboard?tab=jobs", tab: "jobs" },
      { label: "Messages", icon: "inbox", to: "/chat", match: "/chat", badge: unread },
    ] },
    { label: "Network", items: [
      { label: "Events", icon: "events", to: "/events", match: "/events" },
      { label: "Connections", icon: "connections", to: "/connections", match: "/connections" },
      { label: "Organize events", icon: "card", to: "/organizer/events", match: "/organizer" },
    ] },
    { label: "Company", items: [
      { label: "Insights", icon: "chart", to: "/employer-dashboard?tab=analytics", tab: "analytics" },
      { label: "Plan", icon: "billing", to: "/employer-dashboard?tab=subscription", tab: "subscription" },
      { label: "Company settings", icon: "company", to: "/organization/settings", match: "/organization" },
    ] },
  ];

  const isActive = (item: Item) => item.tab
    ? pathname === "/employer-dashboard" && tab === item.tab
    : !!item.match && (pathname === item.match || pathname.startsWith(`${item.match}/`));

  const name = user?.displayName?.trim() || user?.email?.split("@")[0] || "Account";

  return (
    <aside className="employer-theme er-rail" data-collapsed={collapsed ? "true" : "false"} aria-label="Employer navigation">
      <div className="er-brand">
        <Link to="/employer-dashboard" className="flex min-w-0 items-center gap-2" aria-label="LANSA home">
          <img src={lansaIcon} alt="" className="h-7 w-7 shrink-0" />
          <span className="er-label lx-page-title text-lg text-primary">Lansa</span>
        </Link>
        {!narrow && (
          <button type="button" onClick={toggle} className="er-collapse" aria-label={collapsed ? "Expand menu" : "Collapse menu"}>
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      <button type="button" className="er-org" onClick={() => navigate("/organization/settings")} title={activeOrganization?.name || "Company"}>
        <Avatar className="h-9 w-9 shrink-0 rounded-xl">
          <AvatarImage src={activeOrganization?.logo_url || undefined} alt="" className="object-cover" />
          <AvatarFallback className="rounded-xl bg-accent text-primary"><LansaIcon name="company" size={18} /></AvatarFallback>
        </Avatar>
        <span className="er-label min-w-0 text-left">
          <span className="block text-[11px] font-semibold text-muted-foreground">Hiring at</span>
          <span className="block truncate text-sm font-bold text-foreground">{activeOrganization?.name || "Your company"}</span>
        </span>
      </button>

      <nav className="er-nav">
        {groups.map((group) => (
          <div key={group.label}>
            <p className="er-group er-label">{group.label}</p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const active = isActive(item);
                return (
                  <li key={item.label}>
                    <Link to={item.to} className="er-item" aria-current={active ? "page" : undefined} title={collapsed ? item.label : undefined} aria-label={item.label}>
                      <LansaIcon name={item.icon} size={20} className="shrink-0" />
                      <span className="er-label flex-1 truncate">{item.label}</span>
                      {item.badge ? <span className="er-badge">{item.badge > 99 ? "99+" : item.badge}</span> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="er-foot">
        <Link to="/help" className="er-item" title={collapsed ? "Help" : undefined} aria-label="Help">
          <LansaIcon name="help" size={20} className="shrink-0" /><span className="er-label flex-1">Help</span>
        </Link>
        <div className="er-user">
          <span className="er-initial" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
          <span className="er-label min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-foreground">{name}</span>
            <span className="block truncate text-xs text-muted-foreground">{user?.email}</span>
          </span>
          <button type="button" onClick={() => signOut()} className="er-collapse er-label" aria-label="Log out" title="Log out">
            <LansaIcon name="logout" size={18} />
          </button>
        </div>
        {collapsed && (
          <button type="button" onClick={() => signOut()} className="er-item" aria-label="Log out" title="Log out">
            <LansaIcon name="logout" size={20} className="shrink-0" />
          </button>
        )}
      </div>
    </aside>
  );
}
