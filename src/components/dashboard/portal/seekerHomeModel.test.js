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
