import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Bookmark, BookOpen, Briefcase, Building2, CalendarDays, Check, ChevronRight, CreditCard, FileText, LayoutGrid, MessageCircle, PenLine, Send, ShieldCheck, UserRound, Users, Video } from "lucide-react";
import { Drawer, DrawerContent, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { EmployerRow } from "@/components/mobile/employer/employerUi";
import { Illustration, type IllustrationName } from "@/components/common/Illustration";
import { ActivityStream } from "./activity/ActivityStream";
import { careerFeedService, type CareerPost } from "@/services/careerFeedService";
import { categoryLabel, initials } from "@/components/feed/careerFeedModel";
import { useSeekerHomeStats } from "@/hooks/useSeekerHomeStats";
import { buildJourney, isCollapsed } from "./seekerHomeModel";

interface Props {
  userId?: string;
  firstName: string;
  score: number | null;
  certified: boolean | null;
  loading: boolean;
  next: { title: string; description: string; action: string; route: string };
}

const fmt = (n: number | null | undefined) => (n === null || n === undefined ? "–" : String(n));

/** Phone home for seekers: measurable progress, visual shortcuts, and a drawer for everything else. */
export function SeekerMobileHome({ userId, firstName, score, certified, loading, next }: Props) {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [posts, setPosts] = useState<CareerPost[] | null>(null);
  const [feedError, setFeedError] = useState(false);
  const { data: stats, isLoading: statsLoading } = useSeekerHomeStats(userId);

  useEffect(() => {
    const on = () => setCollapsed(isCollapsed(window.scrollY));
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    careerFeedService.list("all", userId, 2).then((p) => alive && setPosts(p)).catch(() => alive && setFeedError(true));
    return () => { alive = false; };
  }, [userId]);

  const s = stats ?? { applications: null, saved: null, connections: null, eventsAttended: null };
  const journey = buildJourney({ score, certified, stats: s });
  const nextMilestone = journey.steps.find((st) => !st.done);
  const ring = 2 * Math.PI * 26;

  const tiles: { label: string; value: number | null; icon: typeof Send; route: string; tone: string }[] = [
    { label: "Applications", value: s.applications, icon: Send, route: "/jobs?tab=saved", tone: "is-navy" },
    { label: "Saved jobs", value: s.saved, icon: Bookmark, route: "/jobs?tab=saved", tone: "is-blue" },
    { label: "Connections", value: s.connections, icon: Users, route: "/connections", tone: "is-orange" },
    { label: "Events attended", value: s.eventsAttended, icon: CalendarDays, route: "/events", tone: "is-soft" },
  ];

  const explore: { title: string; body: string; art: IllustrationName; route: string }[] = [
    { title: "Explore jobs", body: "Swipe through open roles", art: "jobs", route: "/jobs" },
    { title: "Events near you", body: "Meet companies in person", art: "welcome", route: "/events" },
    { title: "Get certified", body: "Free for a limited time", art: "learning", route: "/certification" },
    { title: "Share an update", body: "Show what you're working on", art: "feed", route: "/feed?compose=1" },
  ];

  const go = (route: string) => { setMoreOpen(false); navigate(route); };

  return (
    <div className="seeker-theme ee-screen sk-page">
      <header className={`sk-home-bar${collapsed ? " is-collapsed" : ""}`}>
        <span className="sk-home-bar-title" aria-hidden={!collapsed}>Hi, {firstName}</span>
        <button className="ee-icon-btn" aria-label="Notifications" onClick={() => navigate("/notifications")}><Bell size={21} /></button>
        <button className="ee-icon-btn" aria-label="Everything in LANSA" onClick={() => setMoreOpen(true)}><LayoutGrid size={21} /></button>
      </header>

      <div className="ee-body sk-home">
        <div className={`sk-home-hello${collapsed ? " is-hidden" : ""}`}>
          <p>Welcome back</p>
          <h1>Hi, {firstName}</h1>
        </div>

        <section className="sk-hero" aria-label="Your progress">
          <div className="sk-hero-top">
            <div className="sk-ring" role="img" aria-label={`Career journey ${journey.done} of ${journey.steps.length} milestones`}>
              <svg viewBox="0 0 60 60" width="64" height="64" aria-hidden>
                <circle cx="30" cy="30" r="26" className="sk-ring-track" />
                <circle cx="30" cy="30" r="26" className="sk-ring-fill" strokeDasharray={ring} strokeDashoffset={ring * (1 - journey.percent / 100)} />
              </svg>
              <span>{journey.done}/{journey.steps.length}</span>
            </div>
            <div className="min-w-0">
              <span className="sk-hero-eyebrow">Your next step{score !== null ? ` · Profile ${score}%` : ""}</span>
              <h2>{loading ? "Getting your workspace ready" : next.title}</h2>
            </div>
          </div>
          {!loading && <p className="sk-hero-body">{next.description}</p>}
          {!loading && <button className="sk-next-btn" onClick={() => navigate(next.route)}>{next.action}<ChevronRight size={16} /></button>}
        </section>

        <section aria-label="Your numbers">
          <h2 className="ee-section-label">Your numbers</h2>
          <div className="sk-stats">
            {tiles.map((t) => (
              <button key={t.label} className={`sk-stat ${t.tone}`} onClick={() => navigate(t.route)}>
                <span className="sk-stat-icon"><t.icon size={18} /></span>
                <span className="sk-stat-value">{statsLoading ? <span className="ee-skeleton sk-stat-skel" /> : fmt(t.value)}</span>
                <span className="sk-stat-label">{t.label}</span>
              </button>
            ))}
          </div>
        </section>

        <section aria-label="Career journey" className="sk-journey">
          <div className="flex items-center justify-between">
            <h2 className="ee-section-label">Career journey</h2>
            <span className="sk-journey-count">{journey.percent}%</span>
          </div>
          <div className="sk-progress" aria-hidden><span style={{ width: `${journey.percent}%` }} /></div>
          <ol>
            {journey.steps.map((st) => (
              <li key={st.id}>
                <button className={st.done ? "is-done" : st === nextMilestone ? "is-next" : ""} onClick={() => navigate(st.route)}>
                  <span className="sk-journey-dot">{st.done ? <Check size={14} strokeWidth={3} /> : null}</span>
                  <span className="flex-1 text-left">{st.label}</span>
                  {!st.done && <ChevronRight size={16} />}
                </button>
              </li>
            ))}
          </ol>
        </section>

        <section aria-label="Explore">
          <h2 className="ee-section-label">Explore</h2>
          <div className="sk-rail">
            {explore.map((c) => (
              <button key={c.title} className="sk-rail-card" onClick={() => navigate(c.route)}>
                <Illustration name={c.art} size={96} className="sk-rail-art" />
                <span className="sk-rail-title">{c.title}</span>
                <span className="sk-rail-body">{c.body}</span>
              </button>
            ))}
          </div>
        </section>

        <section aria-label="Professional feed">
          <div className="flex items-center justify-between"><h2 className="ee-section-label">From your network</h2><button className="text-sm font-bold text-primary px-2 min-h-[44px]" onClick={() => navigate("/feed")}>Open feed</button></div>
          <div className="ee-group">
            {posts === null && !feedError && <div className="ee-skeleton h-24 m-3" />}
            {feedError && <EmployerRow icon={PenLine} label="Feed didn't load" detail="Open the feed to try again" onClick={() => navigate("/feed")} />}
            {posts?.length === 0 && <EmployerRow icon={PenLine} label="Share the first update" detail="No members have posted yet" onClick={() => navigate("/feed?compose=1")} />}
            {posts?.map((p) => (
              <button key={p.id} className="ee-row" onClick={() => navigate(`/feed/${p.id}`)}>
                <span className="sk-avatar !w-9 !h-9 !rounded-xl !text-sm" aria-hidden>{initials(p.author_name)}</span>
                <span className="ee-row-text"><span className="ee-row-label">{p.title || p.body.slice(0, 70)}</span><span className="ee-row-detail">{p.author_name || "LANSA member"} · {categoryLabel(p.category)}</span></span>
                <span className="ee-row-trail"><ChevronRight size={18} /></span>
              </button>
            ))}
          </div>
        </section>

        <section aria-label="Recent activity">
          <div className="flex items-center justify-between"><h2 className="ee-section-label">Recent activity</h2><button className="text-sm font-bold text-primary px-2 min-h-[44px]" onClick={() => navigate("/notifications")}>View all</button></div>
          <div className="ee-group p-3"><ActivityStream limit={3} /></div>
        </section>

        <button className="sk-more-btn" onClick={() => setMoreOpen(true)}><LayoutGrid size={18} />Everything in LANSA</button>
      </div>

      <Drawer open={moreOpen} onOpenChange={setMoreOpen} shouldScaleBackground={false}>
        <DrawerContent className="seeker-theme sk-drawer">
          <DrawerTitle className="sk-drawer-title">Everything in LANSA</DrawerTitle>
          <DrawerDescription className="sr-only">All seeker tools and pages</DrawerDescription>
          <div className="sk-drawer-grid">
            {[
              { icon: Briefcase, label: "Jobs", route: "/jobs" },
              { icon: Bookmark, label: "Saved & applied", route: "/jobs?tab=saved" },
              { icon: Building2, label: "Companies", route: "/discovery" },
              { icon: UserRound, label: "My profile", route: "/profile" },
              { icon: FileText, label: "Resume", route: "/profile/resume-editor" },
              { icon: CreditCard, label: "Digital card", route: "/card" },
              { icon: CalendarDays, label: "Events", route: "/events" },
              { icon: Users, label: "Connections", route: "/connections" },
              { icon: MessageCircle, label: "Inbox", route: "/chat" },
              { icon: ShieldCheck, label: "Certification", route: "/certification" },
              { icon: BookOpen, label: "Resources", route: "/resources" },
              { icon: Video, label: "Videos", route: "/content" },
            ].map((i) => (
              <button key={i.label} className="sk-drawer-item" onClick={() => go(i.route)}>
                <span><i.icon size={20} /></span>{i.label}
              </button>
            ))}
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
