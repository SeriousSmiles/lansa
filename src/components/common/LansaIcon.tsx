import type { SVGProps } from "react";

/**
 * LANSA's own reusable icon set: rounded 2px line, a soft duotone fill (--li-tint)
 * and one small signature accent (--li-accent). Colors come from CSS tokens.
 */
export type LansaIconName =
  | "home" | "feed" | "jobs" | "inbox" | "profile" | "bell" | "grid" | "back"
  | "apply" | "saved" | "connections" | "events" | "certified" | "resume"
  | "card" | "company" | "learn" | "video" | "search" | "check" | "chevron" | "edit"
  | "image" | "share" | "refresh" | "close" | "delete" | "link" | "logout"
  | "discover" | "chart" | "plus" | "mail" | "teamAdd" | "help" | "billing" | "match" | "download" | "timer" | "practice" | "coach" | "admin";

const T = { fill: "var(--li-tint, currentColor)", fillOpacity: 0.16, stroke: "none" } as const;
const A = { fill: "var(--li-accent, hsl(var(--lansa-mango)))", stroke: "none" } as const;

const ICONS: Record<LansaIconName, JSX.Element> = {
  admin: <><path {...T} d="m12 3 8 3.5v5c0 4.5-3.3 7.6-8 9.5-4.7-1.9-8-5-8-9.5v-5z" /><path d="m12 3 8 3.5v5c0 4.5-3.3 7.6-8 9.5-4.7-1.9-8-5-8-9.5v-5zM8.5 12l2.3 2.3 4.7-4.8" /><circle {...A} cx="19" cy="5" r="1.6" /></>,
  coach: <><path {...T} d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17A1.5 1.5 0 0 1 4 15.5z" /><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17A1.5 1.5 0 0 1 4 15.5z" /><path d="m7.5 13 3-3 2.2 2.2 2.6-2.6" /><circle {...A} cx="16.6" cy="8.4" r="1.7" /></>,
  download: <><path {...T} d="M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" /><path d="M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4M12 3.5v11m-4-4 4 4 4-4" /><circle {...A} cx="19" cy="6" r="1.5" /></>,
  timer: <><circle {...T} cx="12" cy="13" r="7.5" /><circle cx="12" cy="13" r="7.5" /><path d="M12 9v4l2.5 2M9.5 3h5" /><circle {...A} cx="18.5" cy="5.5" r="1.5" /></>,
  practice: <><circle {...T} cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle {...A} cx="12" cy="12" r="1.7" /></>,
  discover: <><rect {...T} x="6" y="3.5" width="12" height="16" rx="3" transform="rotate(8 12 11.5)" /><rect x="4" y="5" width="12" height="16" rx="3" transform="rotate(-8 10 13)" /><circle cx="10" cy="11" r="2.2" /><path d="M7 17c.7-1.4 1.8-2 3-2s2.3.6 3 2" /><circle {...A} cx="19" cy="5" r="1.6" /></>,
  chart: <><rect {...T} x="4" y="4" width="16" height="16" rx="4" /><path d="M4 20h16M7.5 16v-4M12 16V8M16.5 16v-6" /><circle {...A} cx="16.5" cy="6.5" r="1.6" /></>,
  plus: <><circle {...T} cx="12" cy="12" r="8.5" /><path d="M12 7.5v9M7.5 12h9" /><circle {...A} cx="18.5" cy="5.5" r="1.4" /></>,
  mail: <><rect {...T} x="3.5" y="5.5" width="17" height="13" rx="3" /><rect x="3.5" y="5.5" width="17" height="13" rx="3" /><path d="m4.5 7.5 7.5 5.5 7.5-5.5" /><circle {...A} cx="19.5" cy="5.5" r="1.8" /></>,
  teamAdd: <><circle {...T} cx="9.5" cy="9" r="3.5" /><circle cx="9.5" cy="9" r="3.5" /><path d="M3.5 19.5c.8-3 3-4.6 6-4.6s5.2 1.6 6 4.6M18 8v6M15 11h6" /><circle {...A} cx="18" cy="18" r="1.4" /></>,
  help: <><circle {...T} cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="8.5" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7" /><circle {...A} cx="12" cy="16.8" r="1.3" /></>,
  billing: <><rect {...T} x="3" y="5.5" width="18" height="13" rx="3" /><rect x="3" y="5.5" width="18" height="13" rx="3" /><path d="M3 10h18M7 14.5h3" /><circle {...A} cx="16.5" cy="14.5" r="1.6" /></>,
  match: <><path {...T} d="M12 19.5s-7.5-4.4-7.5-9.7A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.4c0 5.3-7.5 9.7-7.5 9.7z" /><path d="M12 19.5s-7.5-4.4-7.5-9.7A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.4c0 5.3-7.5 9.7-7.5 9.7z" /><circle {...A} cx="19" cy="4.5" r="1.5" /></>,
  logout: <><path {...T} d="M4 4h8v16H4z" /><path d="M12 7V4H4v16h8v-3M9 12h12m-4-4 4 4-4 4" /><circle {...A} cx="7" cy="12" r="1" /></>,
  image: <><rect {...T} x="3.5" y="4" width="17" height="16" rx="3" /><rect x="3.5" y="4" width="17" height="16" rx="3" /><path d="m4 17 5-5 4 4 3-3 4 4" /><circle {...A} cx="15.5" cy="8.5" r="1.8" /></>,
  share: <><path {...T} d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" /><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5M12 15V3m-4 4 4-4 4 4" /><circle {...A} cx="19" cy="7" r="1.5" /></>,
  refresh: <><path d="M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5M4 14a8 8 0 0 0 14 4l3-3m0 5v-5h-5" /><circle {...A} cx="12" cy="12" r="1.6" /></>,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  delete: <><path {...T} d="m6 7 1 13h10l1-13" /><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" /><circle {...A} cx="19" cy="4" r="1.2" /></>,
  link: <><path d="m9 15 6-6M8 10l-3 3a4 4 0 0 0 6 6l3-3M10 8l3-3a4 4 0 0 1 6 6l-3 3" /><circle {...A} cx="5" cy="5" r="1.5" /></>,
  home: <><path {...T} d="M5 10.5 12 5l7 5.5V19a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z" /><path d="M3.5 11.5 12 4.5l8.5 7M6 10v9a1 1 0 0 0 1 1h3.5v-5h3v5H17a1 1 0 0 0 1-1v-9" /><circle {...A} cx="12" cy="10.5" r="1.4" /></>,
  feed: <><rect {...T} x="4" y="4" width="16" height="16" rx="4" /><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M8 14h8M8 17h5" /><rect {...A} x="8" y="7.5" width="8" height="3.5" rx="1.2" /></>,
  jobs: <><rect {...T} x="3.5" y="7.5" width="17" height="12" rx="3" /><rect x="3.5" y="7.5" width="17" height="12" rx="3" /><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 13h17" /><rect {...A} x="10.5" y="11.6" width="3" height="3" rx="1" /></>,
  inbox: <><path {...T} d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17A1.5 1.5 0 0 1 4 15.5z" /><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17A1.5 1.5 0 0 1 4 15.5z" /><circle {...A} cx="9" cy="10.5" r="1.2" /><circle {...A} cx="12" cy="10.5" r="1.2" /><circle {...A} cx="15" cy="10.5" r="1.2" /></>,
  profile: <><circle {...T} cx="12" cy="12" r="8.5" /><circle cx="12" cy="9.5" r="3.2" /><path d="M6.2 18.2c1.3-2.2 3.3-3.3 5.8-3.3s4.5 1.1 5.8 3.3" /><circle cx="12" cy="12" r="8.5" /><circle {...A} cx="18.2" cy="5.8" r="1.6" /></>,
  bell: <><path {...T} d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2.2 2.2 0 0 0 4 0" /><circle {...A} cx="17.5" cy="6" r="2" /></>,
  grid: <><rect {...T} x="4" y="4" width="7" height="7" rx="2.2" /><rect x="4" y="4" width="7" height="7" rx="2.2" /><rect x="13" y="4" width="7" height="7" rx="2.2" /><rect x="4" y="13" width="7" height="7" rx="2.2" /><rect {...A} x="13" y="13" width="7" height="7" rx="3.5" /></>,
  back: <><path d="M14.5 5.5 8 12l6.5 6.5" /><circle {...A} cx="18" cy="12" r="1.4" /></>,
  apply: <><path {...T} d="m4 11 15.5-6.5L14 20l-3-6z" /><path d="m4 11 15.5-6.5L14 20l-3-6zM11 14l8.5-9.5" /><circle {...A} cx="5.5" cy="18.5" r="1.5" /></>,
  saved: <><path {...T} d="M6.5 4h11a1 1 0 0 1 1 1v15l-6.5-4-6.5 4V5a1 1 0 0 1 1-1z" /><path d="M6.5 4h11a1 1 0 0 1 1 1v15l-6.5-4-6.5 4V5a1 1 0 0 1 1-1z" /><circle {...A} cx="12" cy="9.5" r="1.6" /></>,
  connections: <><circle {...T} cx="8.5" cy="9" r="3.5" /><circle cx="8.5" cy="9" r="3.5" /><circle cx="16.5" cy="10" r="2.7" /><path d="M3 19c.7-3 2.9-4.6 5.5-4.6S13.3 16 14 19M14.5 15c2.6-.6 5 .8 6 3.5" /><circle {...A} cx="12.6" cy="5" r="1.4" /></>,
  events: <><rect {...T} x="4" y="5.5" width="16" height="14.5" rx="3" /><rect x="4" y="5.5" width="16" height="14.5" rx="3" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /><path {...A} d="m12 12.3.9 1.9 2 .2-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.2z" /></>,
  certified: <><circle {...T} cx="12" cy="9.5" r="6" /><circle cx="12" cy="9.5" r="6" /><path d="m9.5 9.5 1.8 1.8 3.3-3.4M8.5 14.5 7 21l5-2.5 5 2.5-1.5-6.5" /><circle {...A} cx="17.5" cy="4.5" r="1.4" /></>,
  resume: <><path {...T} d="M6 3.5h8.5L19 8v12.5H6z" /><path d="M6 3.5h8.5L19 8v12.5H6zM14.5 3.5V8H19M9 13h7M9 16.5h5" /><circle {...A} cx="10" cy="9" r="1.6" /></>,
  card: <><rect {...T} x="3" y="6" width="18" height="12" rx="3" /><rect x="3" y="6" width="18" height="12" rx="3" /><path d="M12.5 10.5h5M12.5 13.5h3.5" /><circle {...A} cx="8" cy="12" r="2.2" /></>,
  company: <><path {...T} d="M4.5 20V7.5L12 4l7.5 3.5V20z" /><path d="M4.5 20V7.5L12 4l7.5 3.5V20M3 20h18M9 10h1.5M13.5 10H15M9 13.5h1.5M13.5 13.5H15" /><rect {...A} x="10.5" y="16.5" width="3" height="3.5" rx="1" /></>,
  learn: <><path {...T} d="M12 6.5c-2-1.6-4.7-2-8-1.5v13c3.3-.5 6 0 8 1.5 2-1.5 4.7-2 8-1.5V5c-3.3-.5-6-.1-8 1.5z" /><path d="M12 6.5c-2-1.6-4.7-2-8-1.5v13c3.3-.5 6 0 8 1.5 2-1.5 4.7-2 8-1.5V5c-3.3-.5-6-.1-8 1.5zM12 6.5v13" /><circle {...A} cx="16" cy="9.5" r="1.4" /></>,
  video: <><rect {...T} x="3.5" y="6" width="17" height="12" rx="3" /><rect x="3.5" y="6" width="17" height="12" rx="3" /><path {...A} d="M10.5 9.3v5.4l4.5-2.7z" /></>,
  search: <><circle {...T} cx="10.5" cy="10.5" r="6" /><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5 5" /><circle {...A} cx="8.5" cy="8.5" r="1.3" /></>,
  check: <path d="m5.5 12.5 4 4 9-9" />,
  chevron: <path d="m9.5 6 6 6-6 6" />,
  edit: <><path {...T} d="m15.5 5 3.5 3.5L9 18.5 4.5 19.5 5.5 15z" /><path d="m15.5 5 3.5 3.5L9 18.5 4.5 19.5 5.5 15zM13.5 7l3.5 3.5" /><circle {...A} cx="19" cy="19" r="1.4" /></>,
};

export interface LansaIconProps extends Omit<SVGProps<SVGSVGElement>, "name"> { name: LansaIconName; size?: number; strokeWidth?: number }

export function LansaIcon({ name, size = 22, strokeWidth = 2, className, ...rest }: LansaIconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={strokeWidth}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={`lansa-icon ${className ?? ""}`} {...rest}>
      {ICONS[name]}
    </svg>
  );
}
