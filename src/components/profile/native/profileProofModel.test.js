import { expect, test } from "bun:test";
import { collectProof, nextEditorRoute } from "./profileProofModel.ts";

test("proof only includes safe https links, deduplicated", () => {
  const items = collectProof({
    posts: [{ id: "1", title: "Menu", body: "b", work_url: "https://a.example.com/x" }, { id: "2", title: null, body: "b", work_url: null }],
    projects: [{ id: "p", title: "Site", url: "http://insecure.example.com" }, { id: "q", title: "Dup", url: "https://a.example.com/x" }],
    achievements: [{ id: "a", title: "Award", credentialUrl: "https://cred.example.org" }],
  });
  expect(items.map((i) => i.source)).toEqual(["post", "achievement"]);
});
test("next missing section opens its editor", () => {
  expect(nextEditorRoute([{ key: "education", label: "Add education", cta_route: "" }])).toBe("/profile?action=education");
  expect(nextEditorRoute([{ key: "about_text", label: "Write your About section", cta_route: "/profile" }])).toBe("/profile?action=about_text");
  expect(nextEditorRoute([{ key: "onboarding_done", label: "Finish onboarding", cta_route: "/onboarding" }])).toBe("/onboarding?action=onboarding_done");
  expect(nextEditorRoute([])).toBe(null);
});

test("every profile completion shortcut carries its exact editor action", () => {
  for (const key of ["languages", "skills", "education", "experiences", "about_text", "basic_info", "title", "profile_photo", "visibility_on"]) {
    expect(nextEditorRoute([{ key, label: key, cta_route: "/profile" }])).toBe(`/profile?action=${key}`);
  }
  expect(nextEditorRoute([{ key: "languages", label: "Add a language", cta_route: "/profile?view=preview" }])).toBe("/profile?view=preview&action=languages");
  expect(nextEditorRoute([{ key: "languages", label: "Add a language", cta_route: "/profile?action=languages" }])).toBe("/profile?action=languages");
});
