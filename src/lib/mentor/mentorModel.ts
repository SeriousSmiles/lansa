/** Pure rules for the mentor environment (no React or Supabase), so they stay unit-testable. */
import { MENTOR_PLANS, type MentorTier } from "@/lib/pricing/pricingModel";

export type MentorTab = "home" | "videos" | "documents" | "profile" | "plan";
export const MENTOR_TABS: readonly { id: MentorTab; label: string; short: string; icon: "home" | "video" | "resume" | "profile" | "billing"; title: [string, string]; lede: string }[] = [
  { id: "home", label: "Home", short: "Home", icon: "home", title: ["Your", "studio"], lede: "Everything you share with LANSA members, in one place." },
  { id: "videos", label: "Videos", short: "Videos", icon: "video", title: ["Your", "videos"], lede: "Lessons members can watch in the LANSA library." },
  { id: "documents", label: "Documents", short: "Docs", icon: "resume", title: ["Your", "documents"], lede: "Worksheets, checklists and handouts members can download from Resources." },
  { id: "profile", label: "Mentor profile", short: "Profile", icon: "profile", title: ["Your", "profile"], lede: "How members see you next to your lessons." },
  { id: "plan", label: "Plan", short: "Plan", icon: "billing", title: ["Your", "plan"], lede: "How much you can share, and what comes with it." },
];
const ALIASES: Record<string, MentorTab> = { overview: "home", subscription: "plan", docs: "documents", video: "videos" };
export function mentorTabFromParam(value: string | null | undefined): MentorTab {
  const v = (value || "").toLowerCase();
  return MENTOR_TABS.find((t) => t.id === v)?.id ?? ALIASES[v] ?? "home";
}

export type MentorType = "teacher" | "coach" | "organization";
export const MENTOR_TYPES: readonly { value: MentorType; label: string; detail: string }[] = [
  { value: "teacher", label: "Teacher", detail: "I teach a subject or a trade" },
  { value: "coach", label: "Coach", detail: "I guide people in their career" },
  { value: "organization", label: "Organization", detail: "We train or educate as a team" },
];
export const mentorTypeLabel = (t: string | null | undefined) => MENTOR_TYPES.find((x) => x.value === t)?.label ?? "Mentor";

export const DISPLAY_NAME_MAX = 60;
export const BIO_MAX = 600;
export function validateMentorName(name: string): string | null {
  const n = name.trim();
  if (n.length < 2) return "Add the name members should see.";
  if (n.length > DISPLAY_NAME_MAX) return `Keep it under ${DISPLAY_NAME_MAX} characters.`;
  return null;
}
/** Older bios were saved as rich text; the profile shows and edits plain text. */
export function plainBio(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .replace(/<\/(p|div|li|h[1-6])>|<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n").trim();
}
/** Only web links are accepted for the mentor's own site. */
export function externalLinkProblem(url: string): string | null {
  const u = url.trim();
  if (!u) return null;
  try {
    const parsed = new URL(u);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "Use a link that starts with https://";
    return parsed.hostname.includes(".") ? null : "That link does not look complete.";
  } catch { return "Use a full link, for example https://your-courses.com"; }
}
export const planAllowsLink = (tier: MentorTier) => MENTOR_PLANS[tier].link;

/** How much of a plan allowance is used; an unlimited plan never fills. */
export function usage(used: number, limit: number) {
  const unlimited = !Number.isFinite(limit);
  const count = Math.max(0, used);
  return {
    label: unlimited ? `${count}` : `${count} of ${limit}`,
    of: unlimited ? "no limit" : `of ${limit}`,
    share: unlimited ? (count > 0 ? 1 : 0) : limit <= 0 ? 1 : Math.min(1, count / limit),
    full: !unlimited && count >= limit,
    left: unlimited ? Infinity : Math.max(0, limit - count),
  };
}

export type ApprovalStatus = "pending" | "approved" | "rejected";
export function approvalCopy(status: ApprovalStatus | null | undefined, reason?: string | null) {
  if (status === "approved") return { tone: "lagoon" as const, pill: "Approved", title: "You are approved", body: "You can add lessons and show them to members." };
  if (status === "rejected") return { tone: "coral" as const, pill: "Needs changes", title: "Your account needs changes", body: reason?.trim() || "Update your mentor profile so our team can look again." };
  return { tone: "mango" as const, pill: "In review", title: "Your account is in review", body: "Our team checks every mentor. You can add lessons as soon as you are approved." };
}

export type NextStep = { title: string; body: string; cta: string | null; tab: MentorTab | null; href?: string };
/** One journey-ordered action for the mentor Home. */
export function mentorNextStep(s: { status: ApprovalStatus | null | undefined; hasBio: boolean; videos: number; documents: number; tier: MentorTier }): NextStep {
  const limit = MENTOR_PLANS[s.tier].items;
  if (s.status === "rejected") return { title: "Update your mentor profile", body: "Make the changes our team asked for so they can review you again.", cta: "Open profile", tab: "profile" };
  if (!s.hasBio) return { title: "Tell members what you teach", body: "A short introduction helps people pick your lessons.", cta: "Write my introduction", tab: "profile" };
  if (s.status !== "approved") return { title: "Hang tight, we are reviewing you", body: "You will be able to add lessons once you are approved.", cta: null, tab: null };
  if (s.videos === 0) return { title: "Share your first video", body: "Add a YouTube link or upload a lesson.", cta: "Add a video", tab: "videos" };
  if (s.documents === 0) return { title: "Add a handout", body: "Give members something to download and use.", cta: "Add a document", tab: "documents" };
  if (s.videos >= limit && s.documents >= limit) return { title: "You have used your plan", body: "Move up a plan to share more lessons.", cta: "See plans", tab: "plan" };
  return { title: "See your lessons in the library", body: "Check how members find and open what you shared.", cta: "Open the library", tab: null, href: "/content" };
}
