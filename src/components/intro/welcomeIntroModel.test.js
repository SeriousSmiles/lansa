import { describe, it, expect } from "vitest";
import { INTRO_SLIDES, SLIDE_COMPLETE_AT, isSlideComplete, introStep, nextIntroStep, slideProgress } from "./welcomeIntroModel";

const base = { signedIn: true, accountLoaded: true, setupDone: true, pending: true, seen: false, pathname: "/dashboard" };

describe("welcome intro: who sees it", () => {
  it("never appears in front of log in or sign up", () => {
    expect(introStep({ ...base, signedIn: false, pathname: "/login" })).toBe("none");
    expect(introStep({ ...base, signedIn: false, pathname: "/signup" })).toBe("none");
    expect(introStep({ ...base, signedIn: false, setupDone: false, pending: false, pathname: "/auth" })).toBe("none");
  });
  it("notes a new account while it is still being set up, without showing anything", () => {
    expect(introStep({ ...base, setupDone: false, pending: false, pathname: "/onboarding" })).toBe("remember");
    expect(introStep({ ...base, setupDone: false, pending: true, pathname: "/onboarding" })).toBe("none");
  });
  it("welcomes that new member once setup is finished", () => {
    expect(introStep(base)).toBe("show");
  });
  it("leaves existing members who log in alone", () => {
    expect(introStep({ ...base, pending: false })).toBe("none");
  });
  it("never shows twice, or before the account has loaded", () => {
    expect(introStep({ ...base, seen: true })).toBe("none");
    expect(introStep({ ...base, accountLoaded: false })).toBe("none");
    expect(introStep({ ...base, accountLoaded: false, setupDone: false, pending: false })).toBe("none");
  });
  it("stays out of password recovery, email-link landings and the admin area", () => {
    expect(introStep({ ...base, recovering: true })).toBe("none");
    expect(introStep({ ...base, pathname: "/reset-password" })).toBe("none");
    expect(introStep({ ...base, pathname: "/auth/callback" })).toBe("none");
    expect(introStep({ ...base, pathname: "/admin/users" })).toBe("none");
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
    expect(INTRO_SLIDES).toHaveLength(3);
    expect(nextIntroStep(0)).toBe(1);
    expect(nextIntroStep(1)).toBe(2);
    expect(nextIntroStep(2)).toBe("done");
  });
});
