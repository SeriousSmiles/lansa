import { describe, expect, test } from "bun:test";
import { validatePost, isSafeHttpsUrl, categoryLabel, IMAGE_RATIOS, validatePostImage } from "./careerFeedModel.ts";

describe("career post rules", () => {
  test("picture framing supports square 1:1, portrait 4:6 and rectangle 16:9", () => {
    expect(IMAGE_RATIOS.map((r) => [r.id, r.ratio])).toEqual([["square", 1], ["portrait", 4 / 6], ["landscape", 16 / 9]]);
  });
  test("pictures accept JPG, PNG and WebP, not active SVG files", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp"]) expect(validatePostImage({ type, size: 1000 })).toBeNull();
    expect(validatePostImage({ type: "image/svg+xml", size: 1000 })).not.toBeNull();
  });
  test("pictures are limited to 8 MB", () => {
    expect(validatePostImage({ type: "image/jpeg", size: 8 * 1024 * 1024 })).toBeNull();
    expect(validatePostImage({ type: "image/jpeg", size: 8 * 1024 * 1024 + 1 })).not.toBeNull();
  });
  test("picture framing persists in a cleaned post", () => {
    const path = "abcdef-1234/1234-abcd.webp";
    for (const ratio of ["square", "portrait", "landscape"]) {
      const result = validatePost({ category: "update", body: " My latest work ", image_path: path, image_ratio: ratio });
      expect(result.ok).toBe(true);
      expect(result.value.image_path).toBe(path);
      expect(result.value.image_ratio).toBe(ratio);
    }
  });
  test("invalid framing or image-less framing is rejected", () => {
    expect(validatePost({ category: "update", body: "hi", image_path: "abc/def.webp", image_ratio: "wide" }).ok).toBe(false);
    expect(validatePost({ category: "update", body: "hi", image_ratio: "square" }).ok).toBe(false);
  });
  test("links must be https", () => {
    expect(isSafeHttpsUrl("http://example.com")).toBe(false);
    expect(isSafeHttpsUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpsUrl("https://user:pw@example.com")).toBe(false);
    expect(isSafeHttpsUrl("https://portfolio.example.com/work")).toBe(true);
  });
  test("body is required and capped at 600 characters", () => {
    expect(validatePost({ category: "update", body: "   " }).ok).toBe(false);
    expect(validatePost({ category: "update", body: "a".repeat(601) }).ok).toBe(false);
    expect(validatePost({ category: "update", body: "a".repeat(600) }).ok).toBe(true);
  });
  test("work samples need a title", () => {
    const r = validatePost({ category: "work_sample", body: "Built a menu" });
    expect(r.ok).toBe(false);
    expect(r.errors.title).toBeTruthy();
  });
  test("unknown category is rejected", () => {
    expect(validatePost({ category: "promo", body: "hi" }).ok).toBe(false);
  });
  test("labels", () => {
    expect(categoryLabel("work_sample")).toBe("Work sample");
    expect(categoryLabel("milestone")).toBe("Milestone");
  });
});
