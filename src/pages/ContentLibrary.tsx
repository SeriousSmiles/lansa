import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { PortalPageShell } from "@/components/dashboard/portal/PortalPageShell";
import { Button } from "@/components/ui/button";
import { LansaIcon } from "@/components/common/LansaIcon";
import { supabase } from "@/integrations/supabase/client";
import { usePublishedVideos, extractYouTubeId, getYouTubeThumbnail, type ContentVideo } from "@/hooks/useContentVideos";
import { useVideoMarks } from "@/components/content/useVideoMarks";
import { categoriesOf, durationLabel, filterVideos, nextVideo, orderVideos, parseShow, type ShowFilter } from "@/components/content/contentLibraryModel";

type Video = ContentVideo & { mentor_id?: string | null; is_promoted?: boolean | null; external_link?: string | null };

const thumbOf = (v: Video) => {
  if (v.thumbnail_url) return v.thumbnail_url;
  const id = v.source_type === "youtube" && v.youtube_url ? extractYouTubeId(v.youtube_url) : null;
  return id ? getYouTubeThumbnail(id) : null;
};
const sourceLabel = (v: Video) => (v.mentor_id ? "Mentor" : v.source_type === "youtube" ? "YouTube" : "LANSA");
const safeLink = (url?: string | null) => (url && /^https?:\/\//i.test(url) ? url : null);

function Player({ video }: { video: Video }) {
  const ytId = video.source_type === "youtube" && video.youtube_url ? extractYouTubeId(video.youtube_url) : null;
  const nativeUrl = video.source_type === "native" && video.storage_path
    ? supabase.storage.from("content-videos").getPublicUrl(video.storage_path).data.publicUrl : null;
  return (
    <div className="vd-player">
      {ytId ? (
        <iframe key={video.id} src={`https://www.youtube.com/embed/${ytId}?rel=0`} title={video.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
      ) : nativeUrl ? (
        <video key={video.id} src={nativeUrl} controls preload="metadata" poster={video.thumbnail_url ?? undefined} />
      ) : (
        <p>This video is not available right now.</p>
      )}
    </div>
  );
}

export default function ContentLibrary() {
  const [params, setParams] = useSearchParams();
  const { data, isLoading, isError, refetch } = usePublishedVideos();
  const { marks, canMark, set } = useVideoMarks();
  const [expanded, setExpanded] = useState<string | null>(null);

  const q = params.get("q") ?? "";
  const category = params.get("topic");
  const show = parseShow(params.get("show"));
  const all = useMemo(() => orderVideos((data ?? []) as Video[]), [data]);
  const topics = useMemo(() => categoriesOf(all), [all]);
  const list = useMemo(() => filterVideos(all, { q, category, show }, marks), [all, q, category, show, marks]);
  const current = all.find((v) => v.id === params.get("v")) ?? list[0] ?? null;
  const upNext = current ? nextVideo(list.some((v) => v.id === current.id) ? list : [current, ...list], current.id) : null;
  const filtered = !!q || !!category || show !== "all";

  const update = (patch: Record<string, string | null>, replace = true) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const [k, val] of Object.entries(patch)) { if (val) next.set(k, val); else next.delete(k); }
      return next;
    }, { replace });
  const open = (id: string) => {
    update({ v: id }, false);
    document.getElementById("vd-stage")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const mark = (videoId: string, patch: { saved?: boolean; watched?: boolean }) =>
    set.mutate({ videoId, patch }, { onError: () => toast.error("We could not save that. Please try again.") });
  const share = async (v: Video) => {
    const url = `https://lansa.online/content?v=${v.id}`;
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ title: v.title, url });
      else { await navigator.clipboard.writeText(url); toast.success("Link copied"); }
    } catch (e) {
      if ((e as DOMException)?.name !== "AbortError") toast.error("We could not share this link.");
    }
  };

  const shows: { id: ShowFilter; label: string }[] = [{ id: "all", label: "All videos" }, { id: "saved", label: "Saved" }, { id: "unwatched", label: "Not watched" }];
  const cur = current ? marks[current.id] : undefined;
  const long = (current?.description?.length ?? 0) > 320;
  const watchedCount = all.filter((v) => marks[v.id]?.watched).length;

  return (
    <PortalPageShell tightTop>
      <div className="cz rs vd w-full pb-6 pt-6 lg:pt-8">
        <header className="vd-head">
          <div className="min-w-0">
            <p className="cz-eyebrow">LANSA Videos</p>
            <h1 className="vd-title">Watch and <strong>grow.</strong></h1>
            <p className="vd-sub">Talks and lessons picked to help you think sharper, work better and get hired.</p>
          </div>
          {all.length > 0 && (
            <dl className="vd-stats">
              <div><dt>Videos</dt><dd>{all.length}</dd></div>
              <div><dt>Watched</dt><dd>{canMark ? watchedCount : "–"}<span>/{all.length}</span></dd></div>
            </dl>
          )}
        </header>

        {isLoading ? (
          <div className="vd-layout" aria-busy="true" aria-label="Loading videos">
            <div className="vd-skel vd-skel-player" />
            <div className="grid gap-3">{[0, 1, 2].map((i) => <div key={i} className="vd-skel vd-skel-row" />)}</div>
          </div>
        ) : isError ? (
          <div className="vd-empty">
            <h2>We could not load the videos</h2>
            <p>Check your connection and try again.</p>
            <Button variant="primary" onClick={() => refetch()}>Try again</Button>
          </div>
        ) : all.length === 0 ? (
          <div className="vd-empty">
            <span className="vd-empty-icon"><LansaIcon name="video" size={30} /></span>
            <h2>No videos yet</h2>
            <p>New videos will appear here as soon as they are published.</p>
          </div>
        ) : (
          <div className="vd-layout">
            <main className="min-w-0" id="vd-stage">
              {current && (
                <article className="vd-stage">
                  <Player video={current} />
                  <div className="vd-meta">
                    <span data-tone="blue">{sourceLabel(current)}</span>
                    {current.category && <span data-tone="lagoon">{current.category}</span>}
                    {durationLabel(current.duration_seconds) && <span data-tone="mango"><LansaIcon name="timer" size={14} />{durationLabel(current.duration_seconds)}</span>}
                    {cur?.watched && <span data-tone="done"><LansaIcon name="check" size={14} strokeWidth={3} />Watched</span>}
                  </div>
                  <h2 className="vd-video-title">{current.title}</h2>
                  <div className="vd-actions">
                    <Button variant={cur?.watched ? "pill-white" : "primary"} disabled={!canMark} onClick={() => mark(current.id, { watched: !cur?.watched })}>
                      <LansaIcon name="check" size={18} strokeWidth={2.6} />{cur?.watched ? "Watched" : "Mark as watched"}
                    </Button>
                    <Button variant="pill-white" disabled={!canMark} aria-pressed={!!cur?.saved} onClick={() => mark(current.id, { saved: !cur?.saved })}>
                      <LansaIcon name="saved" size={18} />{cur?.saved ? "Saved" : "Save for later"}
                    </Button>
                    <Button variant="pill-white" onClick={() => share(current)}><LansaIcon name="share" size={18} />Share</Button>
                    {upNext && <Button variant="pill-white" className="vd-next" onClick={() => open(upNext.id)}>Next video<LansaIcon name="chevron" size={18} /></Button>}
                  </div>

                  {current.transformation_promise && (
                    <aside className="vd-promise">
                      <strong>What you will get from this</strong>
                      <p>{current.transformation_promise}</p>
                    </aside>
                  )}
                  {current.education_type && <p className="vd-great"><LansaIcon name="learn" size={18} /><span>Great for <strong>{current.education_type}</strong></span></p>}
                  {current.description && (
                    <section className="vd-desc">
                      <h3>About this video</h3>
                      <p className={long && expanded !== current.id ? "is-clamped" : undefined}>{current.description}</p>
                      {long && (
                        <button type="button" aria-expanded={expanded === current.id} onClick={() => setExpanded(expanded === current.id ? null : current.id)}>
                          {expanded === current.id ? "Show less" : "Show more"}
                        </button>
                      )}
                    </section>
                  )}
                  {current.mentor_id && safeLink(current.external_link) && (
                    <Button asChild variant="pill-white">
                      <a href={safeLink(current.external_link)!} target="_blank" rel="noopener noreferrer"><LansaIcon name="link" size={18} />Visit the mentor's page</a>
                    </Button>
                  )}
                </article>
              )}
            </main>

            <aside className="vd-side" aria-label="Video list">
              <label className="vd-search">
                <LansaIcon name="search" size={18} />
                <span className="sr-only">Search videos</span>
                <input type="search" placeholder="Search videos" value={q} onChange={(e) => update({ q: e.target.value || null })} />
              </label>
              <div className="vd-chips" role="group" aria-label="Show">
                {shows.map((s) => (
                  <button key={s.id} type="button" aria-pressed={show === s.id} onClick={() => update({ show: s.id === "all" ? null : s.id })}>{s.label}</button>
                ))}
              </div>
              {topics.length > 1 && (
                <div className="vd-chips vd-chips-topic" role="group" aria-label="Topic">
                  <button type="button" aria-pressed={!category} onClick={() => update({ topic: null })}>All topics</button>
                  {topics.map((t) => (
                    <button key={t} type="button" aria-pressed={category === t} onClick={() => update({ topic: category === t ? null : t })}>{t}</button>
                  ))}
                </div>
              )}
              <p className="vd-count" aria-live="polite">{list.length} {list.length === 1 ? "video" : "videos"}{filtered ? " match" : ""}</p>

              {list.length === 0 ? (
                <div className="vd-none">
                  <p>{show === "saved" && !q && !category ? "You have not saved any videos yet. Tap Save for later on a video to keep it here." : "No videos match these filters."}</p>
                  <Button variant="pill-white" size="sm" onClick={() => update({ q: null, topic: null, show: null })}>Show all videos</Button>
                </div>
              ) : (
                <ul className="vd-list">
                  {list.map((v) => {
                    const thumb = thumbOf(v);
                    const m = marks[v.id];
                    return (
                      <li key={v.id}>
                        <button type="button" className="vd-item" aria-current={current?.id === v.id ? "true" : undefined} onClick={() => open(v.id)}>
                          <span className="vd-thumb">
                            {thumb ? <img src={thumb} alt="" loading="lazy" /> : <LansaIcon name="video" size={26} />}
                            {durationLabel(v.duration_seconds) && <em>{durationLabel(v.duration_seconds)}</em>}
                            {m?.watched && <i aria-hidden><LansaIcon name="check" size={12} strokeWidth={3.2} /></i>}
                          </span>
                          <span className="vd-item-body">
                            <strong>{v.title}</strong>
                            <small>
                              {current?.id === v.id ? "Now playing" : [v.is_promoted ? "Featured" : null, v.category, sourceLabel(v)].filter(Boolean).join(" · ")}
                              {m?.watched && <span className="sr-only">, watched</span>}
                            </small>
                          </span>
                          {m?.saved && <LansaIcon name="saved" size={18} className="vd-item-saved" aria-label="Saved" />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </aside>
          </div>
        )}
      </div>
    </PortalPageShell>
  );
}
