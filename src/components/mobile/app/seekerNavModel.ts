/** Seeker phone navigation: four fixed tabs around one smart centre button that holds every other page. */
export type SeekerTab = "home" | "jobs" | "more" | "inbox" | "profile";

export const SEEKER_TABS: { id: SeekerTab; label: string; icon: string; to: string }[] = [
  { id: "home", label: "Home", icon: "home", to: "/dashboard" },
  { id: "jobs", label: "Jobs", icon: "jobs", to: "/jobs" },
  { id: "more", label: "More", icon: "grid", to: "" },
  { id: "inbox", label: "Inbox", icon: "inbox", to: "/chat" },
  { id: "profile", label: "Profile", icon: "profile", to: "/profile" },
];

export interface SeekerMenuItem { id: string; label: string; icon: string; route: string; /** Path prefixes that belong to this page when it has no tab of its own. */ paths?: string[] }
export interface SeekerMenuGroup { title: string; tone: "mango" | "lagoon" | "coral"; items: SeekerMenuItem[] }

/** Every page that has no tab, grouped the way people look for it. */
export const SEEKER_MENU: SeekerMenuGroup[] = [
  { title: "Learn and grow", tone: "mango", items: [
    { id: "resources", label: "Resources", icon: "learn", route: "/resources", paths: ["/resources"] },
    { id: "videos", label: "Videos", icon: "video", route: "/content", paths: ["/content"] },
    { id: "certification", label: "Certification", icon: "certified", route: "/certification", paths: ["/certification"] },
  ] },
  { title: "Community", tone: "coral", items: [
    { id: "feed", label: "Feed", icon: "feed", route: "/feed", paths: ["/feed"] },
    { id: "events", label: "Events", icon: "events", route: "/events", paths: ["/events", "/e/"] },
    { id: "connections", label: "Connections", icon: "connections", route: "/connections", paths: ["/connections"] },
  ] },
  { title: "Your tools", tone: "lagoon", items: [
    { id: "resume", label: "Resume", icon: "resume", route: "/profile/resume-editor" },
    { id: "card", label: "Digital card", icon: "card", route: "/profile?action=share-qr" },
    { id: "saved", label: "Saved & applied", icon: "saved", route: "/jobs?tab=saved" },
    { id: "activity", label: "Activity", icon: "bell", route: "/notifications", paths: ["/notifications"] },
  ] },
];

/** The menu page a path belongs to, or null when the path sits under a tab. */
export function seekerMenuItemFor(pathname: string): SeekerMenuItem | null {
  for (const group of SEEKER_MENU) for (const item of group.items) {
    if (item.paths?.some((p) => pathname === p || pathname.startsWith(p.endsWith("/") ? p : `${p}/`))) return item;
  }
  return null;
}

/** Maps any seeker path to exactly one bottom-tab id; pages from the menu light the centre button. */
export function seekerTabFor(pathname: string): SeekerTab {
  if (pathname.startsWith("/jobs") || pathname.startsWith("/discovery") || pathname.startsWith("/opportunity-discovery")) return "jobs";
  if (pathname.startsWith("/chat")) return "inbox";
  if (pathname.startsWith("/profile") || pathname === "/card") return "profile";
  if (seekerMenuItemFor(pathname)) return "more";
  return "home";
}
