import { PROFILE_QR_DESTINATION } from "@/utils/profileQr";
import {
  COACH_FIELDS, DAILY_REPLY_LIMIT, parseSkills, repliesLeft, type CoachAction, type CoachBlock, type CoachField,
} from "../../../supabase/functions/lansa-coach/coachSpec";

export * from "../../../supabase/functions/lansa-coach/coachSpec";

export interface CoachMessage { id: string; role: "user" | "assistant"; content: string; blocks: CoachBlock[]; quick_replies: string[]; created_at: string }

/** Where each coach button leads; one place so a button can never point somewhere unplanned. */
export const COACH_ACTION_ROUTES: Record<CoachAction, string> = {
  share_qr_card: PROFILE_QR_DESTINATION,
  open_resume: "/profile/resume-editor",
  take_certification: "/certification",
  browse_jobs: "/jobs",
  open_resources: "/resources",
  edit_profile: "/profile",
  open_events: "/events",
};

/** Seeker pages where the tuck-away coach button shows; focused tasks (exams, resume editor, chats) stay clear. */
const COACH_PAGES = ["/dashboard", "/profile", "/jobs", "/resources", "/content", "/certification", "/feed", "/events", "/connections", "/notifications"];
export function showCoachButtonOn(pathname: string): boolean {
  if (pathname.startsWith("/profile/") || pathname.startsWith("/certification/")) return false;
  return COACH_PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** The coach's day follows Curaçao, matching the server's count. */
export function coachDay(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Curacao" }).format(now);
}

export function counterLabel(used: number): string {
  const left = repliesLeft(used);
  return left === 0 ? "No replies left today" : `${left} of ${DAILY_REPLY_LIMIT} replies left today`;
}

/** The profile change a confirmed suggestion makes: text fields are replaced, skills are added to what is there. */
export function profilePatch(field: CoachField, value: string, currentSkills: string[] = []): Record<string, unknown> | null {
  const spec = COACH_FIELDS[field];
  if (field === "skills") {
    const have = new Set(currentSkills.map((s) => s.trim().toLowerCase()));
    const add = parseSkills(value).filter((s) => !have.has(s.toLowerCase()));
    return add.length ? { skills: [...currentSkills, ...add] } : null;
  }
  const text = value.trim().slice(0, spec.max);
  return text ? { [spec.column]: text } : null;
}

/** True when the profile already holds what the card suggests, so the card can show it as saved. */
export function isApplied(field: CoachField, value: string, profile: Record<string, unknown> | null | undefined): boolean {
  if (!profile) return false;
  if (field === "skills") {
    const have = new Set(((profile.skills as string[]) ?? []).map((s) => s.trim().toLowerCase()));
    const want = parseSkills(value);
    return want.length > 0 && want.every((s) => have.has(s.toLowerCase()));
  }
  return String(profile[COACH_FIELDS[field].column] ?? "").trim() === value.trim();
}
