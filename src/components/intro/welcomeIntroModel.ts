/**
 * The welcome intro shown once per device before sign-in or sign-up (LANSA new look campaign).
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

export const INTRO_SEEN_KEY = "lansa.welcomeIntro.v1";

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

/**
 * Show the intro only to someone who has not seen it on this device, is not signed in,
 * and is not arriving through an email link (confirmation, recovery, sign-in code) that must finish first.
 */
export function shouldShowIntro(input: { seen: boolean; signedIn: boolean; search?: string; hash?: string }): boolean {
  if (input.seen || input.signedIn) return false;
  const carried = `${input.search || ""}&${(input.hash || "").replace(/^#/, "")}`;
  if (/(^|[?&])(code|token|token_hash|access_token|refresh_token|type|error|error_description)=/.test(carried)) return false;
  return true;
}

export function readIntroSeen(): boolean {
  try { return window.localStorage.getItem(INTRO_SEEN_KEY) === "1"; } catch { return false; }
}

export function markIntroSeen(): void {
  try { window.localStorage.setItem(INTRO_SEEN_KEY, "1"); } catch { /* private mode: the intro simply shows again */ }
}
