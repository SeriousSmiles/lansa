import { describe, it, expect } from "vitest";
import { INTRO_SLIDES, SLIDE_COMPLETE_AT, isSlideComplete, nextIntroStep, shouldShowIntro, slideProgress } from "./welcomeIntroModel";

describe("welcome intro: who sees it", () => {
  it("shows to a first-time visitor who is not signed in", () => {
    expect(shouldShowIntro({ seen: false, signedIn: false, search: "", hash: "" })).toBe(true);
    expect(shouldShowIntro({ seen: false, signedIn: false, search: "?role=employer" })).toBe(true);
  });
  it("never shows again once seen, or to a signed-in member", () => {
    expect(shouldShowIntro({ seen: true, signedIn: false })).toBe(false);
    expect(shouldShowIntro({ seen: false, signedIn: true })).toBe(false);
  });
  it("stays out of the way of email links that must finish first", () => {
    expect(shouldShowIntro({ seen: false, signedIn: false, hash: "#access_token=abc&type=recovery" })).toBe(false);
    expect(shouldShowIntro({ seen: false, signedIn: false, search: "?code=123" })).toBe(false);
    expect(shouldShowIntro({ seen: false, signedIn: false, search: "?next=/x&token_hash=abc" })).toBe(false);
    expect(shouldShowIntro({ seen: false, signedIn: false, hash: "#error=access_denied" })).toBe(false);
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
