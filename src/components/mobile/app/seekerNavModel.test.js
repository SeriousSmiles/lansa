import { expect, test } from "bun:test";
import { seekerTabFor, seekerMenuItemFor, SEEKER_MENU, SEEKER_TABS } from "./seekerNavModel.ts";

test("each seeker destination lights exactly one tab", () => {
  expect(seekerTabFor("/dashboard")).toBe("home");
  expect(seekerTabFor("/discovery")).toBe("jobs");
  expect(seekerTabFor("/chat/t1")).toBe("inbox");
  expect(seekerTabFor("/profile/resume-editor")).toBe("profile");
  expect(seekerTabFor("/card")).toBe("profile");
});

test("pages without a tab light the centre button and name themselves", () => {
  expect(seekerTabFor("/resources")).toBe("more");
  expect(seekerTabFor("/resources/island-phrasebook")).toBe("more");
  expect(seekerTabFor("/certification/office")).toBe("more");
  expect(seekerTabFor("/feed/abc")).toBe("more");
  expect(seekerTabFor("/notifications")).toBe("more");
  expect(seekerMenuItemFor("/resources/island-phrasebook")?.label).toBe("Resources");
  expect(seekerMenuItemFor("/e/konekta")?.label).toBe("Events");
  expect(seekerMenuItemFor("/content")?.label).toBe("Videos");
  expect(seekerMenuItemFor("/jobs")).toBeNull();
  expect(seekerMenuItemFor("/contentious")).toBeNull();
});

test("there are five slots with the smart button in the middle, and no page is listed twice", () => {
  expect(SEEKER_TABS.map((t) => t.id)).toEqual(["home", "jobs", "more", "inbox", "profile"]);
  const ids = SEEKER_MENU.flatMap((g) => g.items.map((i) => i.id));
  expect(new Set(ids).size).toBe(ids.length);
});
