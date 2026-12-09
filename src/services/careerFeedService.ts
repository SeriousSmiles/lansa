import { supabase } from "@/integrations/supabase/client";
import { getSessionUser } from "@/lib/auth/sessionUser";
import { validatePost, type FeedCategory, type FeedFilter, type PostDraft, type ImageRatio } from "@/components/feed/careerFeedModel";
import { prepareFeedImage } from "@/components/feed/feedImage";
import { fetchCertSectors } from "@/services/certSealService";

export interface CareerPost {
  id: string;
  author_id: string;
  category: FeedCategory;
  title: string | null;
  body: string;
  work_url: string | null;
  author_name: string | null;
  author_title: string | null;
  created_at: string;
  author_photo?: string | null;
  /** Passed certification exams, shown as seals on the author photo. */
  author_sectors?: string[];
  image_path?: string | null;
  image_ratio?: ImageRatio | null;
  image_url?: string | null;
}

// The generated database types lag behind new tables; keep the untyped client local to this service.
const db = supabase as any;
const COLS = "id,author_id,category,title,body,work_url,author_name,author_title,created_at,image_path,image_ratio";
const IMAGE_BUCKET = "career-post-images";

async function withMedia(posts: CareerPost[]): Promise<CareerPost[]> {
  if (!posts.length) return posts;
  const paths = posts.flatMap((p) => p.image_path ? [p.image_path] : []);
  const authors = [...new Set(posts.map((p) => p.author_id))];
  const [photos, images, sectors] = await Promise.all([
    db.rpc("career_author_photos", { p_authors: authors }),
    paths.length ? supabase.storage.from(IMAGE_BUCKET).createSignedUrls(paths, 3600) : Promise.resolve({ data: [] }),
    // Seals are decoration: a failed read must never hide the feed.
    fetchCertSectors(authors).catch(() => new Map<string, string[]>()),
  ]);
  const photoMap = new Map<string, string>((photos.data || []).map((p: { author_id: string; photo_url: string }) => [p.author_id, p.photo_url]));
  const imageMap = new Map((images.data || []).map((i) => [i.path, i.signedUrl]));
  return posts.map((p) => ({ ...p, author_photo: photoMap.get(p.author_id) ?? null, author_sectors: sectors.get(p.author_id) ?? [], image_url: imageMap.get(p.image_path ?? "") ?? null }));
}

export const careerFeedService = {
  async list(filter: FeedFilter, userId: string, limit = 40): Promise<CareerPost[]> {
    if (filter === "saved") {
      const { data, error } = await db.from("career_post_bookmarks").select(`created_at, post:career_posts(${COLS})`).eq("user_id", userId).order("created_at", { ascending: false }).limit(limit);
      if (error) throw error;
      return withMedia((data || []).map((r: any) => r.post).filter(Boolean));
    }
    let q = db.from("career_posts").select(COLS).order("created_at", { ascending: false }).limit(limit);
    if (filter !== "all") q = q.eq("category", filter);
    const { data, error } = await q;
    if (error) throw error;
    return withMedia(data || []);
  },
  async get(id: string): Promise<CareerPost | null> {
    const { data, error } = await db.from("career_posts").select(COLS).eq("id", id).maybeSingle();
    if (error) throw error;
    return data ? (await withMedia([data]))[0] ?? null : null;
  },
  async byAuthor(authorId: string): Promise<CareerPost[]> {
    const { data, error } = await db.from("career_posts").select(COLS).eq("author_id", authorId).order("created_at", { ascending: false }).limit(50);
    if (error) throw error;
    return withMedia(data || []);
  },
  async create(draft: PostDraft, file?: File | null, ratio: ImageRatio = "square"): Promise<CareerPost> {
    const validation = validatePost(draft);
    if (!validation.ok) throw new Error("Check your post before publishing.");
    let path: string | null = null;
    if (file) {
      const { data: { user } } = await getSessionUser();
      if (!user) throw new Error("Sign in to post a picture.");
      const blob = await prepareFeedImage(file, ratio);
      path = `${user.id}/${crypto.randomUUID()}.webp`;
      const { error } = await supabase.storage.from(IMAGE_BUCKET).upload(path, blob, { contentType: "image/webp", upsert: false });
      if (error) throw error;
    }
    try {
      const { data, error } = await db.from("career_posts").insert({ category: draft.category, title: draft.title ?? null, body: draft.body, work_url: draft.work_url ?? null, image_path: path, image_ratio: path ? ratio : null }).select(COLS).single();
      if (error) throw error;
      // A media-read failure after a successful insert must never encourage duplicate posting.
      try { return (await withMedia([data]))[0] ?? data; } catch { return data; }
    } catch (error) {
      if (path) await supabase.storage.from(IMAGE_BUCKET).remove([path]);
      throw error;
    }
  },
  async remove(id: string): Promise<void> {
    const { data: post } = await db.from("career_posts").select("image_path").eq("id", id).maybeSingle();
    const { error } = await db.from("career_posts").delete().eq("id", id);
    if (error) throw error;
    if (post?.image_path) await supabase.storage.from(IMAGE_BUCKET).remove([post.image_path]);
  },
  async savedIds(userId: string): Promise<Set<string>> {
    const { data, error } = await db.from("career_post_bookmarks").select("post_id").eq("user_id", userId);
    if (error) throw error;
    return new Set((data || []).map((r: any) => r.post_id));
  },
  async setSaved(userId: string, postId: string, saved: boolean): Promise<void> {
    const { error } = saved
      ? await db.from("career_post_bookmarks").insert({ user_id: userId, post_id: postId })
      : await db.from("career_post_bookmarks").delete().eq("user_id", userId).eq("post_id", postId);
    if (error && error.code !== "23505") throw error;
  },
};
