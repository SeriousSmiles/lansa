import { expect, test } from "bun:test";
import { buildJourney, isCollapsed } from "./seekerHomeModel.ts";

const none = { applications: 0, saved: 0, connections: 0, eventsAttended: 0 };
test("new seeker has no milestones done", () => {
  const j = buildJourney({ score: 40, certified: false, stats: none });
  expect(j.done).toBe(0);
  expect(j.percent).toBe(0);
});
test("each real milestone counts from real numbers", () => {
  const j = buildJourney({ score: 100, certified: true, stats: { applications: 2, saved: 1, connections: 3, eventsAttended: 1 } });
  expect(j.done).toBe(5);
  expect(j.percent).toBe(100);
});
test("unknown counts are not treated as done", () => {
  expect(buildJourney({ score: null, certified: null, stats: { applications: null, saved: null, connections: null, eventsAttended: null } }).done).toBe(0);
});
test("header collapses only after the title scrolls away", () => {
  expect(isCollapsed(10)).toBe(false);
  expect(isCollapsed(80)).toBe(true);
});

import { nextStepFor, greetingFor } from "./seekerHomeModel.ts";
import { nextEditorRoute } from "../../profile/native/profileProofModel.ts";
const all = { applications: 1, saved: 1, connections: 1, eventsAttended: 1 };
test("home profile next step opens the same missing editor as Profile", () => {
  const route = nextEditorRoute([{ key: "languages", label: "Add a language", cta_route: "/profile" }]);
  expect(nextStepFor({ score: 95, certified: true, stats: all, profileStep: { label: "Add a language", route } }).route).toBe("/profile?action=languages");
});
test("next step follows the journey order", () => {
  expect(nextStepFor({ score: 30, certified: false, stats: none }).id).toBe("profile");
  expect(nextStepFor({ score: 100, certified: false, stats: none }).id).toBe("certified");
  expect(nextStepFor({ score: 100, certified: true, stats: none }).id).toBe("apply");
  expect(nextStepFor({ score: 100, certified: true, stats: { ...none, applications: 2 } }).id).toBe("event");
  expect(nextStepFor({ score: 100, certified: true, stats: { ...all, connections: 0 } }).id).toBe("connect");
  expect(nextStepFor({ score: 100, certified: true, stats: all }).id).toBe("momentum");
});
test("unknown counts never become the next step", () => {
  const unknown = { applications: null, saved: null, connections: null, eventsAttended: null };
  expect(nextStepFor({ score: 100, certified: true, stats: unknown }).id).toBe("momentum");
});
test("new members are welcomed, returning members welcomed back", () => {
  expect(greetingFor(20, 0)).toBe("Welcome to LANSA");
  expect(greetingFor(80, 1)).toBe("Welcome back");
});
