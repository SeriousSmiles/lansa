import { describe, test, expect } from "bun:test";
import { announcementPost, announcementSize, companyMeta, fitLines, ANNOUNCE_STYLES } from "./companyAnnouncementModel";
import { validatePost } from "./careerFeedModel";

describe("new on LANSA announcement", () => {
  test("the card comes in 4:6, 1:1 and rectangle shapes", () => {
    const shape = (r) => { const s = announcementSize(r); return s.width / s.height; };
    expect(shape("portrait")).toBeCloseTo(4 / 6, 5);
    expect(shape("square")).toBe(1);
    expect(shape("landscape")).toBeCloseTo(16 / 9, 5);
  });
  test("there are several gradient backgrounds to choose from", () => {
    expect(ANNOUNCE_STYLES.length).toBeGreaterThanOrEqual(4);
    expect(new Set(ANNOUNCE_STYLES.map((s) => s.stops.join())).size).toBe(ANNOUNCE_STYLES.length);
  });
  test("the post says the company is new on LANSA and is a valid feed post", () => {
    const post = announcementPost({ name: "  Blue Bay   Hotel ", city: "Willemstad", country: "Curaçao" });
    expect(post.title).toBe("Blue Bay Hotel is now on LANSA");
    expect(post.body).toContain("from Willemstad, Curaçao");
    expect(validatePost(post).ok).toBe(true);
    expect(validatePost(announcementPost({ name: "x".repeat(100) })).ok).toBe(true);
  });
  test("nothing is announced without a company name", () => {
    expect(announcementPost({ name: " " })).toBeNull();
  });
  test("the card line shows industry and place when known", () => {
    expect(companyMeta({ name: "A", industry: "Hospitality", city: "Oranjestad", country: "Aruba" })).toBe("Hospitality · Oranjestad, Aruba");
    expect(companyMeta({ name: "A" })).toBe("");
  });
  test("long names shrink, wrap and are cut rather than overflow", () => {
    const measure = (size, s) => s.length * size * 0.5;
    expect(fitLines("Blue Bay", 600, 3, [100, 60], measure)).toEqual({ size: 100, lines: ["Blue Bay"] });
    expect(fitLines("Blue Bay Hotel and Beach Resort", 600, 3, [100, 60], measure).lines.length).toBeLessThanOrEqual(3);
    const cut = fitLines("Supercalifragilisticexpialidocious Holdings International Group Limited Curaçao", 300, 2, [100, 40], measure);
    expect(cut.lines.length).toBe(2);
    cut.lines.forEach((l) => expect(measure(40, l)).toBeLessThanOrEqual(300));
    expect(cut.lines[1].endsWith("…")).toBe(true);
  });
});
