/**
 * The welcome screens (LANSA new look campaign). Two journeys, each shown once per member:
 * - "event": the three event screens, right after someone's first RSVP.
 * - "general": three screens about LANSA itself, worded for the member's account type,
 *   for every member whose account is set up (brand new or returning).
 * Pure rules live here so the host, the screens and the tests agree.
 */
export type IntroTone = "night" | "navy" | "coral" | "lagoon" | "mango" | "sky";
export type IntroArt = "pass" | "connect" | "photos" | "object";
export type IntroKind = "event" | "general";
export type IntroAudience = "job_seeker" | "employer" | "mentor";

export interface IntroSlide {
  id: string;
  tone: IntroTone;
  art: IntroArt;
  /** Which floating picture an "object" screen shows (resolved in WelcomeIntro). */
  image?: string;
  titleTop: string;
  titleAccent: string;
  body: string;
  /** Words on the slide-to-continue control. */
  slideLabel: string;
}

const NEXT = "Slide for next";
const START = "Slide to get started";

/** Owner-approved event screens: keep layout, copy and colours. */
export const EVENT_INTRO_SLIDES: IntroSlide[] = [
  { id: "pass", tone: "night", art: "pass", titleTop: "Your pass.", titleAccent: "Your night.", body: "RSVP in a few taps. Keep your entry QR ready for the door.", slideLabel: NEXT },
  { id: "connect", tone: "coral", art: "connect", titleTop: "Meet once.", titleAccent: "Stay in touch.", body: "Scan a connection card to save a name, a face and a way to follow up.", slideLabel: NEXT },
  { id: "beyond", tone: "lagoon", art: "photos", titleTop: "Beyond", titleAccent: "the event.", body: "Build a profile to find work, or introduce your company to the people you want to hire.", slideLabel: START },
];

export const GENERAL_INTRO_SLIDES: Record<IntroAudience, IntroSlide[]> = {
  job_seeker: [
    { id: "coach", tone: "coral", art: "object", image: "seeker-coach", titleTop: "Your coach.", titleAccent: "On your side.", body: "Practise interview answers, sharpen your profile and plan your next move with the LANSA coach.", slideLabel: NEXT },
    { id: "certified", tone: "navy", art: "object", image: "seeker-cert", titleTop: "Prove it.", titleAccent: "Get certified.", body: "Pass a sector exam and earn a seal on your profile that employers look for.", slideLabel: NEXT },
    { id: "jobs", tone: "mango", art: "object", image: "seeker-jobs", titleTop: "Swipe to", titleAccent: "your next job.", body: "Swipe through vacancies in Curaçao and start talking when an employer is interested too.", slideLabel: START },
  ],
  employer: [
    { id: "talent", tone: "navy", art: "object", image: "employer-talent", titleTop: "Meet talent.", titleAccent: "Already certified.", body: "Every candidate you see has passed a LANSA exam and been verified.", slideLabel: NEXT },
    { id: "match", tone: "mango", art: "object", image: "employer-match", titleTop: "Swipe. Match.", titleAccent: "Start talking.", body: "Show interest in a candidate. When it is mutual, a chat opens so you can take it from there.", slideLabel: NEXT },
    { id: "post", tone: "lagoon", art: "object", image: "employer-post", titleTop: "Post a job.", titleAccent: "Meet applicants.", body: "Publish a vacancy in a few steps and review everyone who applies in one place.", slideLabel: START },
  ],
  mentor: [
    { id: "share", tone: "mango", art: "object", image: "mentor-share", titleTop: "Share what", titleAccent: "you know.", body: "Publish videos and guidance for people building their careers in Curaçao.", slideLabel: NEXT },
    { id: "studio", tone: "sky", art: "object", image: "mentor-studio", titleTop: "Your Mentor", titleAccent: "studio.", body: "Keep all your content in one place. New pieces go live once LANSA has reviewed them.", slideLabel: NEXT },
    { id: "grow", tone: "navy", art: "object", image: "mentor-grow", titleTop: "Start free.", titleAccent: "Grow from there.", body: "You begin on the Free plan and can move up whenever you are ready.", slideLabel: START },
  ],
};

/** The screens for a journey; an unknown account type gets the job seeker wording. */
export function introSlides(kind: IntroKind, audience?: string | null): IntroSlide[] {
  if (kind === "event") return EVENT_INTRO_SLIDES;
  return GENERAL_INTRO_SLIDES[audience as IntroAudience] ?? GENERAL_INTRO_SLIDES.job_seeker;
}

/** How far (0..1) the handle must travel before the slide counts; anything less springs back. */
export const SLIDE_COMPLETE_AT = 0.85;

export function slideProgress(offset: number, travel: number): number {
  if (!(travel > 0) || !Number.isFinite(offset)) return 0;
  return Math.min(1, Math.max(0, offset / travel));
}

export function isSlideComplete(offset: number, travel: number): boolean {
  return slideProgress(offset, travel) >= SLIDE_COMPLETE_AT;
}

/** The next screen, or "done" after the last one. */
export function nextIntroStep(index: number, total = 3): number | "done" {
  return index >= total - 1 ? "done" : index + 1;
}

/** Screens where a welcome must never appear: password recovery, email-link landings, the admin area and the unsubscribe page. */
const INTRO_BLOCKED_PATHS = /^\/(reset-password|forgot-password|auth\/callback|admin|unsubscribe)(\/|$)/;
/** Where a first RSVP lands (see lib/events/AGENTS.md): /e/:slug/card?welcome=1. */
const FIRST_RSVP_PATH = /^\/e\/[^/]+\/card\/?$/;
/** Event, contact-card and account-setup screens: the general welcome waits until the member is in the app itself. */
const GENERAL_WAIT_PATHS = /^\/(e|c|onboarding|login|signup|auth)(\/|$)/;

/**
 * Which welcome to open now, if any. Never in front of log in or sign up (nobody is signed in there).
 * - "event": signed in and just landed from a first RSVP, not welcomed to events before.
 * - "general": signed in, account set up, not welcomed before, and on a normal app screen.
 */
export function introFor(input: {
  signedIn: boolean; accountLoaded: boolean; setupDone: boolean; seenGeneral: boolean; seenEvent: boolean;
  pathname?: string; search?: string; recovering?: boolean;
}): IntroKind | "none" {
  if (!input.signedIn || !input.accountLoaded || input.recovering) return "none";
  const path = input.pathname || "";
  if (INTRO_BLOCKED_PATHS.test(path)) return "none";
  if (FIRST_RSVP_PATH.test(path) && new URLSearchParams(input.search || "").get("welcome") === "1") {
    return input.seenEvent ? "none" : "event";
  }
  if (!input.setupDone || input.seenGeneral || GENERAL_WAIT_PATHS.test(path)) return "none";
  return "general";
}

const key = (kind: IntroKind, userId: string) => `lansa.welcomeIntro.v3.seen.${kind}.${userId}`;

export function readIntroSeen(kind: IntroKind, userId: string): boolean {
  try { return window.localStorage.getItem(key(kind, userId)) === "1"; } catch { return false; }
}
export function markIntroSeen(kind: IntroKind, userId: string): void {
  try { window.localStorage.setItem(key(kind, userId), "1"); } catch { /* private mode: it may show again next visit */ }
}
