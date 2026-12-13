import type { Account, Job, Person } from './model';
import type { Product, Story } from './product';
import { client } from './client';
import { validatePost } from '../../src/components/feed/careerFeedModel';
import {
  EMPLOYER_ACTIVITY_TYPES,
  isEmployerActivity,
} from '../../src/components/mobile/employer/employerActivityModel';

const cols =
  'id,author_id,author_name,author_title,category,title,body,work_url,created_at,image_path' as const;
async function count(query: PromiseLike<{ count: number | null; error: unknown }>) {
  try {
    const r = await query;
    return r.error ? null : (r.count ?? 0);
  } catch {
    return null;
  }
}
const check = <T>(r: { data: T; error: { message: string } | null }) => {
  if (r.error) throw new Error(r.error.message);
  return r.data;
};

export function liveProduct(
  account: Account,
  jobs: () => Promise<Job[]>,
  getPerson: () => Promise<Person>,
): Product {
  const db = client(),
    uid = account.person.id;
  return {
    async progress() {
      const exact = { count: 'exact', head: true } as const;
      const [applications, saved, eventsAttended, connections, completion, cert] =
        await Promise.all([
          count(
            db
              .from('job_applications_v2')
              .select('id', exact)
              .eq('applicant_user_id', uid)
              .neq('status', 'withdrawn'),
          ),
          count(
            db
              .from('swipes')
              .select('id', exact)
              .eq('swiper_user_id', uid)
              .eq('context', 'job')
              .eq('direction', 'right'),
          ),
          count(
            db
              .from('event_registrations')
              .select('id', exact)
              .eq('user_id', uid)
              .not('checked_in_at', 'is', null),
          ),
          db.rpc('my_event_connections').then((r) => (r.error ? null : (r.data || []).length)),
          db
            .from('profile_completion_state')
            .select('score,missing_steps')
            .eq('user_id', uid)
            .maybeSingle(),
          db
            .from('user_certifications')
            .select('lansa_certified,verified')
            .eq('user_id', uid)
            .maybeSingle(),
        ]);
      const steps = completion.data?.missing_steps;
      const next =
        Array.isArray(steps) && steps[0] && typeof steps[0] === 'object' ? steps[0] : null;
      return {
        stats: { applications, saved, eventsAttended, connections },
        score: completion.error ? null : (completion.data?.score ?? 0),
        certified: cert.error ? null : !!(cert.data?.lansa_certified && cert.data?.verified),
        profileStep:
          next && 'label' in next && typeof next.label === 'string'
            ? {
                label: next.label,
                route: typeof next.cta_route === 'string' ? next.cta_route : '/profile',
              }
            : undefined,
      };
    },
    async hiring() {
      const org = account.org?.id;
      if (!org) throw new Error('Choose a company to see hiring activity.');
      const exact = { count: 'exact', head: true } as const;
      const [list, total, pending, matches] = await Promise.all([
        jobs(),
        count(db.from('job_applications_v2').select('id', exact).eq('organization_id', org)),
        count(
          db
            .from('job_applications_v2')
            .select('id', exact)
            .eq('organization_id', org)
            .eq('status', 'pending'),
        ),
        count(
          db
            .from('matches')
            .select('id', exact)
            .or('user_a.eq.' + uid + ',user_b.eq.' + uid)
            .or('user_a.neq.' + uid + ',user_b.neq.' + uid),
        ),
      ]);
      const openJobs = list.filter((j) => j.active);
      const counts = await Promise.all(
        openJobs.map((j) =>
          count(
            db
              .from('job_applications_v2')
              .select('id', exact)
              .eq('organization_id', org)
              .eq('job_id', j.id)
              .eq('status', 'pending'),
          ),
        ),
      );
      return {
        open: openJobs.length,
        total,
        pending,
        matches,
        attention: openJobs.flatMap((job, i) => (counts[i] ? [{ job, count: counts[i]! }] : [])),
      };
    },
    async stories(filter) {
      const bookmarks = db.from('career_post_bookmarks').select('post_id').eq('user_id', uid);
      let query = db
        .from('career_posts')
        .select(cols)
        .order('created_at', { ascending: false })
        .limit(40);
      if (filter !== 'all' && filter !== 'saved') query = query.eq('category', filter);
      const [posts, marks] = await Promise.all([
        filter === 'saved'
          ? db
              .from('career_post_bookmarks')
              .select('post:career_posts(' + cols + ')')
              .eq('user_id', uid)
              .order('created_at', { ascending: false })
              .limit(40)
              .then((r) => {
                // PostgREST cannot infer nested columns from a composed select string.
                type FeedRow = Awaited<typeof query>['data'];
                const nested = check(r) as unknown as Array<{
                  post: NonNullable<FeedRow>[number] | null;
                }>;
                return (nested || []).flatMap((row) => (row.post ? [row.post] : []));
              })
          : query.then((r) => check(r) || []),
        bookmarks.then((r) => new Set((check(r) || []).map((b) => b.post_id))),
      ]);
      const paths = posts.flatMap((p) => (p.image_path ? [p.image_path] : []));
      const authors = [...new Set(posts.map((p) => p.author_id))];
      const [images, photos] = await Promise.all([
        paths.length
          ? db.storage
              .from('career-post-images')
              .createSignedUrls(paths, 3600)
              .then((r) => r.data || [])
          : [],
        authors.length
          ? db.rpc('career_author_photos', { p_authors: authors }).then((r) => r.data || [])
          : [],
      ]);
      return posts.map(
        (p): Story => ({
          id: p.id,
          authorId: p.author_id,
          author: p.author_name || 'LANSA member',
          caption: p.author_title,
          category: p.category,
          title: p.title,
          body: p.body,
          date: p.created_at,
          workUrl: p.work_url,
          saved: marks.has(p.id),
          image: images.find((i) => i.path === p.image_path)?.signedUrl,
          portrait: photos.find((x) => x.author_id === p.author_id)?.photo_url,
        }),
      );
    },
    async publish(input) {
      const valid = validatePost(input);
      if (!valid.ok) throw new Error(Object.values(valid.errors)[0]);
      check(await db.from('career_posts').insert(valid.value));
    },
    async bookmark(id, save) {
      const r = save
        ? await db.from('career_post_bookmarks').insert({ user_id: uid, post_id: id })
        : await db.from('career_post_bookmarks').delete().eq('user_id', uid).eq('post_id', id);
      if (r.error && r.error.code !== '23505') throw new Error(r.error.message);
    },
    async activity() {
      let q = db
        .from('notifications')
        .select('id,title,message,created_at,type,metadata')
        .eq('user_id', uid)
        .order('created_at', { ascending: false })
        .limit(20);
      if (account.role === 'employer') q = q.in('type', [...EMPLOYER_ACTIVITY_TYPES]);
      return (check(await q) || [])
        .filter(
          (n) =>
            account.role !== 'employer' ||
            isEmployerActivity(
              { type: n.type, metadata: n.metadata as { other_user_id?: unknown } | null },
              uid,
            ),
        )
        .map((n) => ({ id: n.id, title: n.title, detail: n.message, date: n.created_at || '' }));
    },
    profile: getPerson,
    async updateBasics(input) {
      if (!input.name.trim()) throw new Error('Enter your name.');
      check(
        await db
          .from('user_profiles')
          .update({
            name: input.name.trim(),
            title: input.title.trim(),
            location: input.location.trim(),
            about_text: input.about.trim(),
          })
          .eq('user_id', uid)
          .select('user_id')
          .single(),
      );
    },
  };
}
