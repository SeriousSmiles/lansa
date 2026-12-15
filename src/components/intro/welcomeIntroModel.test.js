import { describe, it, expect } from "vitest";
import { EVENT_INTRO_SLIDES, GENERAL_INTRO_SLIDES, SLIDE_COMPLETE_AT, introFor, introSlides, isSlideComplete, nextIntroStep, slideProgress } from "./welcomeIntroModel";

const base = { signedIn: true, accountLoaded: true, setupDone: true, seenGeneral: false, seenEvent: false, pathname: "/dashboard", search: "" };
const firstRsvp = { ...base, setupDone: false, pathname: "/e/konekta/card", search: "?welcome=1" };

describe("welcome intro: who sees which journey", () => {
  it("never appears in front of log in or sign up", () => {
    expect(introFor({ ...base, signedIn: false, pathname: "/login" })).toBe("none");
    expect(introFor({ ...base, signedIn: false, pathname: "/signup" })).toBe("none");
    expect(introFor({ ...base, pathname: "/login" })).toBe("none");
    expect(introFor({ ...base, pathname: "/signup" })).toBe("none");
  });
  it("welcomes every member whose account is set up, new or returning, to LANSA itself", () => {
    expect(introFor(base)).toBe("general");
    expect(introFor({ ...base, seenEvent: true })).toBe("general");
  });
  it("waits until account setup is finished", () => {
    expect(introFor({ ...base, setupDone: false, pathname: "/onboarding" })).toBe("none");
    expect(introFor({ ...base, pathname: "/onboarding" })).toBe("none");
  });
  it("shows the event screens only right after a first RSVP", () => {
    expect(introFor(firstRsvp)).toBe("event");
    expect(introFor({ ...firstRsvp, setupDone: true })).toBe("event");
    expect(introFor({ ...firstRsvp, search: "" })).toBe("none");
    expect(introFor({ ...firstRsvp, pathname: "/e/konekta/pass" })).toBe("none");
    expect(introFor({ ...base, pathname: "/e/konekta" })).toBe("none");
  });
  it("shows each journey once", () => {
    expect(introFor({ ...base, seenGeneral: true })).toBe("none");
    expect(introFor({ ...firstRsvp, seenEvent: true })).toBe("none");
    expect(introFor({ ...firstRsvp, setupDone: true, seenEvent: true })).toBe("none");
  });
  it("waits for the account to load", () => {
    expect(introFor({ ...base, accountLoaded: false })).toBe("none");
    expect(introFor({ ...firstRsvp, accountLoaded: false })).toBe("none");
  });
  it("stays out of password recovery, email-link landings, the admin area and unsubscribe", () => {
    expect(introFor({ ...base, recovering: true })).toBe("none");
    for (const pathname of ["/reset-password", "/auth/callback", "/admin/users", "/unsubscribe"]) {
      expect(introFor({ ...base, pathname })).toBe("none");
    }
  });
});

describe("welcome intro: screens per journey", () => {
  it("keeps the event screens about the event", () => {
    expect(introSlides("event", "employer").map((s) => s.id)).toEqual(["pass", "connect", "beyond"]);
  });
  it("words the LANSA welcome for the member's account type", () => {
    expect(introSlides("general", "job_seeker").map((s) => s.id)).toEqual(["coach", "certified", "jobs"]);
    expect(introSlides("general", "employer").map((s) => s.id)).toEqual(["talent", "match", "post"]);
    expect(introSlides("general", "mentor").map((s) => s.id)).toEqual(["share", "studio", "grow"]);
    expect(introSlides("general", undefined)).toBe(GENERAL_INTRO_SLIDES.job_seeker);
  });
  it("never repeats a picture across screens", () => {
    const images = Object.values(GENERAL_INTRO_SLIDES).flat().map((s) => s.image);
    expect(images.every(Boolean)).toBe(true);
    expect(new Set(images).size).toBe(images.length);
  });
});

describe("welcome intro: slide to continue", () => {
  it("only counts a slide dragged nearly all the way to the right", () => {
    expect(isSlideComplete(100, 240)).toBe(false);
    expect(isSlideComplete(240 * SLIDE_COMPLETE_AT - 1, 240)).toBe(false);
    expect(isSlideComplete(240 * SLIDE_COMPLETE_AT, 240)).toBe(true);
    expect(isSlideComplete(999, 240)).toBe(true);
  });
  it("never completes before the track is measured or when dragged left", () => {
    expect(isSlideComplete(50, 0)).toBe(false);
    expect(slideProgress(-40, 240)).toBe(0);
    expect(slideProgress(NaN, 240)).toBe(0);
  });
  it("walks through three screens and then finishes", () => {
    expect(EVENT_INTRO_SLIDES).toHaveLength(3);
    for (const set of Object.values(GENERAL_INTRO_SLIDES)) expect(set).toHaveLength(3);
    expect(nextIntroStep(0)).toBe(1);
    expect(nextIntroStep(1)).toBe(2);
    expect(nextIntroStep(2)).toBe("done");
  });
});
