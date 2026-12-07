import { useEffect, useState } from "react";
import { EventJourneyHome } from "@/components/events/journey/EventJourneyHome";
import { useNavigate } from "react-router-dom";
import { PenLine } from "lucide-react";
import { LansaIcon, type LansaIconName } from "@/components/common/LansaIcon";
import { Drawer, DrawerContent, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { EmployerRow } from "@/components/mobile/employer/employerUi";
import { Illustration, type IllustrationName } from "@/components/common/Illustration";
import { ActivityStream } from "./activity/ActivityStream";
import { careerFeedService, type CareerPost } from "@/services/careerFeedService";
import { categoryLabel } from "@/components/feed/careerFeedModel";
import { FeedAvatar } from "@/components/feed/FeedAvatar";
import { useSeekerHomeStats } from "@/hooks/useSeekerHomeStats";
import { buildJourney, greetingFor, isCollapsed, nextStepFor } from "./seekerHomeModel";
import { PROFILE_QR_DESTINATION } from "@/utils/profileQr";
import { useAuth } from "@/contexts/UnifiedAuthProvider";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface Props {
  userId?: string;
  firstName: string;
  score: number | null;
  certified: boolean | null;
  loading: boolean;
  profileStep?: { label?: string; route?: string } | null;
}

const fmt = (n: number | null | undefined) => (n === null || n === undefined ? "–" : String(n));

/** Phone home for seekers: measurable progress, visual shortcuts, and a drawer for everything else. */
export function SeekerMobileHome({ userId, firstName, score, certified, loading, profileStep }: Props) {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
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
  const next = nextStepFor({ score, certified, stats: s, profileStep });
  const hello = greetingFor(score, journey.done);
  const ring = 2 * Math.PI * 26;

  const tiles: { label: string; value: number | null; icon: LansaIconName; route: string; tone: string }[] = [
    { label: "Applications", value: s.applications, icon: "apply", route: "/jobs?tab=saved", tone: "is-navy" },
    { label: "Saved jobs", value: s.saved, icon: "saved", route: "/jobs?tab=saved", tone: "is-mango" },
    { label: "Connections", value: s.connections, icon: "connections", route: "/connections", tone: "is-coral" },
    { label: "Events attended", value: s.eventsAttended, icon: "events", route: "/events", tone: "is-lagoon" },
  ];

  const explore: { title: string; body: string; art: IllustrationName; route: string; tone: string }[] = [
    { title: "Explore jobs", body: "Swipe through open roles", art: "jobs", route: "/jobs", tone: "is-mango" },
    { title: "Events near you", body: "Meet companies in person", art: "welcome", route: "/events", tone: "is-lagoon" },
    { title: "Get certified", body: "Free for a limited time", art: "learning", route: "/certification", tone: "is-coral" },
    { title: "Share an update", body: "Show what you're working on", art: "feed", route: "/feed?compose=1", tone: "is-sky" },
  ];

  const go = (route: string) => { setMoreOpen(false); navigate(route); };
  const logOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setLogoutError(false);
    try {
      const result = await signOut();
      if (result?.error) throw result.error;
      setMoreOpen(false);
      navigate("/login", { replace: true });
    } catch {
      setLogoutError(true);
      toast.error("Couldn't log out. Please try again.");
    } finally { setSigningOut(false); }
  };

  return (
    <div className="seeker-theme ee-screen sk-page">
      <header className={`sk-home-bar${collapsed ? " is-collapsed" : ""}`}>
        <span className="sk-home-bar-title" aria-hidden={!collapsed}>Hi, {firstName}</span>
        <button className="ee-icon-btn" aria-label="Notifications" onClick={() => navigate("/notifications")}><LansaIcon name="bell" size={23} /></button>
        <button className="ee-icon-btn" aria-label="Everything in LANSA" onClick={() => setMoreOpen(true)}><LansaIcon name="grid" size={23} /></button>
      </header>

      <div className="ee-body sk-home">
        <div className={`sk-home-hello${collapsed ? " is-hidden" : ""}`}>
          <p>{hello}</p>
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
          {!loading && <button className="sk-next-btn" onClick={() => navigate(next.route)}>{next.action}<LansaIcon name="chevron" size={16} /></button>}
        </section>

        <EventJourneyHome />
        <section aria-label="Your numbers">
          <h2 className="ee-section-label">Your numbers</h2>
          <div className="sk-stats">
            {tiles.map((t) => (
              <button key={t.label} className={`sk-stat ${t.tone}`} onClick={() => navigate(t.route)}>
                <span className="sk-stat-icon"><LansaIcon name={t.icon} size={20} /></span>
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
                  <span className="sk-journey-dot">{st.done ? <LansaIcon name="check" size={14} strokeWidth={3} /> : null}</span>
                  <span className="flex-1 text-left">{st.label}</span>
                  {!st.done && <LansaIcon name="chevron" size={16} />}
                </button>
              </li>
            ))}
          </ol>
        </section>

        <section aria-label="Explore">
          <h2 className="ee-section-label">Explore</h2>
          <div className="sk-rail">
            {explore.map((c) => (
              <button key={c.title} className={`sk-rail-card ${c.tone}`} onClick={() => navigate(c.route)}>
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
                <FeedAvatar name={p.author_name} photo={p.author_photo} sectors={p.author_sectors} size="sm" />
                <span className="ee-row-text"><span className="ee-row-label">{p.title || p.body.slice(0, 70)}</span><span className="ee-row-detail">{p.author_name || "LANSA member"} · {categoryLabel(p.category)}</span></span>
                <span className="ee-row-trail"><LansaIcon name="chevron" size={18} /></span>
              </button>
            ))}
          </div>
        </section>

        <section aria-label="Recent activity">
          <div className="flex items-center justify-between"><h2 className="ee-section-label">Recent activity</h2><button className="text-sm font-bold text-primary px-2 min-h-[44px]" onClick={() => navigate("/notifications")}>View all</button></div>
          <div className="ee-group p-3"><ActivityStream limit={3} /></div>
        </section>

        <button className="sk-more-btn" onClick={() => setMoreOpen(true)}><LansaIcon name="grid" size={19} />Everything in LANSA</button>
      </div>

      <Drawer open={moreOpen} onOpenChange={setMoreOpen} shouldScaleBackground={false}>
        <DrawerContent className="seeker-theme sk-drawer sk-home-menu">
          <DrawerTitle className="sk-drawer-title">Everything in LANSA</DrawerTitle>
          <DrawerDescription className="sr-only">All seeker tools and pages</DrawerDescription>
          <div className="sk-drawer-grid">
            {[
              { icon: "jobs" as LansaIconName, label: "Jobs", route: "/jobs" },
              { icon: "saved" as LansaIconName, label: "Saved & applied", route: "/jobs?tab=saved" },
              { icon: "profile" as LansaIconName, label: "My profile", route: "/profile" },
              { icon: "resume" as LansaIconName, label: "Resume", route: "/profile/resume-editor" },
              { icon: "card" as LansaIconName, label: "Digital card", route: PROFILE_QR_DESTINATION },
              { icon: "events" as LansaIconName, label: "Events", route: "/events" },
              { icon: "connections" as LansaIconName, label: "Connections", route: "/connections" },
              { icon: "inbox" as LansaIconName, label: "Inbox", route: "/chat" },
              { icon: "certified" as LansaIconName, label: "Certification", route: "/certification" },
              { icon: "learn" as LansaIconName, label: "Resources", route: "/resources" },
              { icon: "video" as LansaIconName, label: "Videos", route: "/content" },
            ].map((i) => (
              <button key={i.label} className="sk-drawer-item" onClick={() => go(i.route)}>
                <span><LansaIcon name={i.icon} size={22} /></span>{i.label}
              </button>
            ))}
          </div>
          <div className="sk-menu-account">
            <Button variant="ghost" className="sk-menu-logout" onClick={logOut} disabled={signingOut}>
              <LansaIcon name="logout" size={22} />{signingOut ? "Logging out…" : "Log out"}
            </Button>
            {logoutError && <p role="alert" className="text-sm text-destructive px-3 pb-2">Couldn't log out. Please try again.</p>}
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
