/**
 * The welcome intro shown once to a new member right after account setup (LANSA new look campaign).
 * Pure rules live here so the gate, the screens and the tests agree.
 */
export type IntroTone = "night" | "coral" | "lagoon";
export type IntroArt = "pass" | "connect" | "photos";

export interface IntroSlide {
  id: string;
  tone: IntroTone;
  art: IntroArt;
  titleTop: string;
  titleAccent: string;
  body: string;
  /** Words on the slide-to-continue control. */
  slideLabel: string;
}

export const INTRO_SLIDES: IntroSlide[] = [
  { id: "pass", tone: "night", art: "pass", titleTop: "Your pass.", titleAccent: "Your night.", body: "RSVP in a few taps. Keep your entry QR ready for the door.", slideLabel: "Slide for next" },
  { id: "connect", tone: "coral", art: "connect", titleTop: "Meet once.", titleAccent: "Stay in touch.", body: "Scan a connection card to save a name, a face and a way to follow up.", slideLabel: "Slide for next" },
  { id: "beyond", tone: "lagoon", art: "photos", titleTop: "Beyond", titleAccent: "the event.", body: "Build a profile to find work, or introduce your company to the people you want to hire.", slideLabel: "Slide to get started" },
];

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
export function nextIntroStep(index: number, total = INTRO_SLIDES.length): number | "done" {
  return index >= total - 1 ? "done" : index + 1;
}

export type IntroStep = "none" | "remember" | "show";

/** Screens where the welcome must never appear: password recovery, email-link landings and the admin area. */
const INTRO_BLOCKED_PATHS = /^\/(reset-password|forgot-password|auth\/callback|admin)(\/|$)/;

/**
 * The welcome belongs to brand-new members, after their account exists and setup is done:
 * - "remember": this signed-in account has not finished setup yet, so it is new; note that on this device.
 * - "show": that same account has now finished setup and has not been welcomed yet.
 * - "none": signed out, still loading, an existing member who never needed setup here, or already welcomed.
 * It never appears in front of log in or sign up.
 */
export function introStep(input: {
  signedIn: boolean; accountLoaded: boolean; setupDone: boolean; pending: boolean; seen: boolean;
  pathname?: string; recovering?: boolean;
}): IntroStep {
  if (!input.signedIn || !input.accountLoaded || input.seen) return "none";
  if (!input.setupDone) return input.pending ? "none" : "remember";
  if (!input.pending || input.recovering) return "none";
  if (INTRO_BLOCKED_PATHS.test(input.pathname || "")) return "none";
  return "show";
}

const key = (kind: "pending" | "seen", userId: string) => `lansa.welcomeIntro.v2.${kind}.${userId}`;
const read = (k: string) => { try { return window.localStorage.getItem(k) === "1"; } catch { return false; } };
const write = (k: string) => { try { window.localStorage.setItem(k, "1"); } catch { /* private mode: the welcome is simply skipped */ } };

export const readIntroPending = (userId: string) => read(key("pending", userId));
export const markIntroPending = (userId: string) => write(key("pending", userId));
export const clearIntroPending = (userId: string) => { try { window.localStorage.removeItem(key("pending", userId)); } catch { /* nothing stored */ } };
export const readIntroSeen = (userId: string) => read(key("seen", userId));
export const markIntroSeen = (userId: string) => write(key("seen", userId));
