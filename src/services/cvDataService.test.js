import { beforeEach, expect, mock, test } from "bun:test";
let saved;
const client = { from: () => {
  const chain = { select: () => chain, eq: () => chain, maybeSingle: async () => ({ data: { about_text: "Existing biography", skills: [] }, error: null }), upsert: async (value) => { saved = value; return { error: null }; } };
  return chain;
} };
mock.module("@/integrations/supabase/client", () => ({ supabase: client }));
mock.module("sonner", () => ({ toast: { success: () => {}, error: () => {} } }));
const { CVDataService } = await import("./cvDataService");
beforeEach(() => { saved = {}; });
test("confirmed CV summary persists in the real About me column", async () => {
  await CVDataService.applyCVDataToProfile("member", { personalInfo: { summary: "My reviewed biography." } });
  expect(saved.about_text).toBe("My reviewed biography.");
  expect(saved.user_id).toBe("member");
});
test("an unchecked or absent summary leaves existing About me untouched", async () => {
  await CVDataService.applyCVDataToProfile("member", { personalInfo: { name: "Ana" } });
  expect(saved).not.toHaveProperty("about_text");
});
test("empty summaries do not erase an existing About me", async () => {
  await CVDataService.applyCVDataToProfile("member", { personalInfo: { summary: "  " } });
  expect(saved).not.toHaveProperty("about_text");
});
