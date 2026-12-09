import { beforeEach, describe, expect, mock, test } from "bun:test";

const author = "11111111-1111-4111-8111-111111111111";
const post = { id: "post-1", author_id: author, category: "update", title: null, body: "My first project", work_url: null, author_name: "Member", author_title: null, created_at: "2026-12-04T15:00:00Z" };
let insertError = null;
let mediaFailure = false;
let inserted = null;
const removed = [];
const uploaded = [];
const photoCalls = [];
const signedCalls = [];
let insertCount = 0;
const client = {
  auth: { getSession: async () => ({ data: { session: { user: { id: author } } }, error: null }) },
  rpc: async (_name, args) => { photoCalls.push(args); if (mediaFailure) throw new Error("Read unavailable"); return { data: [{ author_id: author, photo_url: "https://example.com/photo.webp" }] }; },
  storage: { from: () => ({
    upload: async (path) => { uploaded.push(path); return { error: null }; },
    remove: async (paths) => { removed.push(paths); return { error: null }; },
    createSignedUrls: async (paths) => { signedCalls.push(paths); return { data: paths.map((path) => ({ path, signedUrl: `https://example.com/${path}` })) }; },
  }) },
  from: () => {
    let operation = "list";
    const chain = {
      select: () => chain, eq: () => chain, order: () => chain, limit: () => chain,
      insert: (value) => { operation = "insert"; inserted = value; insertCount++; return chain; },
      single: async () => ({ data: { ...post, ...inserted }, error: insertError }),
      then: (resolve) => Promise.resolve({ data: operation === "list" ? [{ ...post, image_path: `${author}/image.webp`, image_ratio: "square" }] : [], error: null }).then(resolve),
    };
    return chain;
  },
};
mock.module("@/integrations/supabase/client", () => ({ supabase: client }));
mock.module("@/components/feed/feedImage", () => ({ prepareFeedImage: async () => new Blob(["picture"], { type: "image/webp" }) }));
const { careerFeedService } = await import("./careerFeedService");

beforeEach(() => { inserted = null; insertError = null; mediaFailure = false; insertCount = 0; removed.length = 0; uploaded.length = 0; photoCalls.length = 0; signedCalls.length = 0; });
describe("picture post persistence", () => {
  test("text-only posts do not upload a picture", async () => {
    const result = await careerFeedService.create({ category: "update", body: "My first project" });
    expect(uploaded).toHaveLength(0);
    expect(result.image_path).toBeNull();
    expect(result.image_ratio).toBeNull();
  });
  test("uploaded picture belongs to signed-in author and selected ratio persists", async () => {
    const result = await careerFeedService.create({ category: "update", body: "My first project" }, new File(["photo"], "photo.png"), "portrait");
    expect(uploaded).toHaveLength(1);
    expect(uploaded[0].startsWith(`${author}/`)).toBe(true);
    expect(result.image_path).toBe(uploaded[0]);
    expect(result.image_ratio).toBe("portrait");
    expect(result.image_url).toContain(uploaded[0]);
  });
  test("failed post removes the unattached upload", async () => {
    insertError = new Error("Rejected");
    await expect(careerFeedService.create({ category: "update", body: "My first project" }, new File(["photo"], "photo.png"))).rejects.toThrow("Rejected");
    expect(removed).toEqual([uploaded]);
  });
  test("media read failure after successful publish never reports failed creation", async () => {
    mediaFailure = true;
    const result = await careerFeedService.create({ category: "update", body: "My first project" }, new File(["photo"], "photo.png"));
    expect(result.id).toBe("post-1");
    expect(insertCount).toBe(1);
    expect(removed).toHaveLength(0);
  });
  test("Feed reads author photos and image URLs in batches", async () => {
    const result = await careerFeedService.list("all", author);
    expect(photoCalls).toEqual([{ p_authors: [author] }]);
    expect(signedCalls).toEqual([[`${author}/image.webp`]]);
    expect(result[0].author_photo).toBe("https://example.com/photo.webp");
    expect(result[0].image_url).toContain("image.webp");
  });
});