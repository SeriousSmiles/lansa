import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { PortalPageShell } from "@/components/dashboard/portal/PortalPageShell";
import { Button } from "@/components/ui/button";
import { LansaIcon } from "@/components/common/LansaIcon";
import { IllustratedEmpty } from "@/components/common/Illustration";
import { HOSPITALITY_RESOURCES, getPillar } from "@/lib/resources/hospitalityResources";
import { RESOURCE_COVERS } from "@/components/resources/resourceCovers";
import { useResourceProgress, type ProgressMap } from "@/components/resources/useResourceProgress";
import { downloadMentorDocument, useMentorNames, usePublishedDocuments, type MentorDocument, type MentorName } from "@/components/resources/useMentorDocuments";
import { usePublishedVideos, extractYouTubeId, getYouTubeThumbnail, type ContentVideo } from "@/hooks/useContentVideos";
import { durationLabel } from "@/components/content/contentLibraryModel";
import {
  FILE_KIND_LABEL, INDUSTRIES, KINDS, SCENARIOS, fileSizeLabel, filterLibrary, guideScenario, parseKind, parseTopic, splitShelves, topicLabel, usedTopics,
  type LibraryItem, type LibraryKind, type TopicOption,
} from "@/lib/resources/resourceLibraryModel";
import heroPhoto from "@/assets/resources/hub-hero.jpg";

type Video = ContentVideo & { mentor_id?: string | null; industry?: string | null; scenario?: string | null };
type Item = LibraryItem & { guide?: (typeof HOSPITALITY_RESOURCES)[number]; video?: Video; doc?: MentorDocument };

const GUIDE_ITEMS: Item[] = HOSPITALITY_RESOURCES.map((r) => ({
  key: `guide-${r.slug}`, kind: "guide", source: "lansa", title: r.title, summary: r.kicker, industry: "hospitality",
  scenario: guideScenario(r.slug, r.pillar), keywords: `${getPillar(r.pillar)?.label ?? ""} ${r.summary}`, guide: r,
}));

const thumbOf = (v: Video) => {
  if (v.thumbnail_url) return v.thumbnail_url;
  const id = v.source_type === "youtube" && v.youtube_url ? extractYouTubeId(v.youtube_url) : null;
  return id ? getYouTubeThumbnail(id) : null;
};

function Byline({ mentor }: { mentor?: MentorName }) {
  if (!mentor) return <p className="lb-by"><span className="lb-by-face" aria-hidden="true">M</span>Mentor on LANSA</p>;
  return (
    <p className="lb-by">
      {mentor.profile_image
        ? <img className="lb-by-face" src={mentor.profile_image} alt="" loading="lazy" />
        : <span className="lb-by-face" aria-hidden="true">{mentor.display_name.trim().charAt(0).toUpperCase()}</span>}
      {mentor.display_name}
    </p>
  );
}

function Tags({ item }: { item: Item }) {
  const industry = topicLabel(INDUSTRIES, item.industry), scenario = topicLabel(SCENARIOS, item.scenario);
  if (!industry && !scenario) return null;
  return <ul className="lb-tags">{industry && <li>{industry}</li>}{scenario && <li>{scenario}</li>}</ul>;
}

function Card({ item, progress, mentors }: { item: Item; progress?: ProgressMap; mentors: Record<string, MentorName> }) {
  const kind = KINDS.find((k) => k.id === item.kind)!.one;
  if (item.guide) {
    const r = item.guide, mine = progress?.[r.slug];
    return (
      <Link to={`/resources/${r.slug}`} className="rs-card lb-card" data-tone={getPillar(r.pillar)?.tone}>
        <div className="rs-card-cover">
          <img src={RESOURCE_COVERS[r.slug]} alt="" loading="lazy" />
          <span className="lb-kind"><LansaIcon name="learn" size={14} />{kind}</span>
          {mine?.passed && <span className="rs-card-done lb-done"><LansaIcon name="check" size={14} strokeWidth={3} />Completed</span>}
        </div>
        <div className="rs-card-body">
          <h3>{r.title}</h3>
          <p>{r.kicker}</p>
          <Tags item={item} />
          <ul className="rs-card-meta">
            <li><LansaIcon name="learn" size={16} />{r.readMinutes} min guide</li>
            <li><LansaIcon name="practice" size={16} />{r.exercise.minutes} min practice</li>
            <li><LansaIcon name="download" size={16} />PDF</li>
          </ul>
          {mine && !mine.passed && <span className="rs-card-best">Best so far {mine.best_score} of {mine.total}</span>}
        </div>
      </Link>
    );
  }
  if (item.video) {
    const v = item.video, thumb = thumbOf(v), mins = durationLabel(v.duration_seconds);
    return (
      <Link to={`/content?v=${v.id}`} className="rs-card lb-card" data-tone="blue">
        <div className="rs-card-cover lb-video-cover">
          {thumb ? <img src={thumb} alt="" loading="lazy" /> : <span className="lb-cover-blank" />}
          <span className="lb-kind"><LansaIcon name="video" size={14} />{kind}</span>
          <span className="lb-play" aria-hidden="true" />
        </div>
        <div className="rs-card-body">
          <h3>{v.title}</h3>
          {(v.transformation_promise || v.description) && <p className="lb-clamp">{v.transformation_promise || v.description}</p>}
          <Tags item={item} />
          {item.source === "mentor" && <Byline mentor={mentors[v.mentor_id ?? ""]} />}
          <ul className="rs-card-meta">
            {mins && <li><LansaIcon name="timer" size={16} />{mins}</li>}
            {v.category && <li>{v.category}</li>}
          </ul>
        </div>
      </Link>
    );
  }
  const d = item.doc!;
  const get = () => downloadMentorDocument(d).catch(() => toast.error("We could not open this document. Please try again."));
  return (
    <article className="rs-card lb-card" data-tone="mango">
      <div className="rs-card-cover lb-doc-cover" data-file={d.file_kind}>
        <span className="lb-doc-sheet" aria-hidden="true"><b>{FILE_KIND_LABEL[d.file_kind] ?? "File"}</b><i /><i /><i /></span>
        <span className="lb-kind"><LansaIcon name="resume" size={14} />{kind}</span>
      </div>
      <div className="rs-card-body">
        <h3>{d.title}</h3>
        {d.description && <p className="lb-clamp">{d.description}</p>}
        <Tags item={item} />
        <Byline mentor={mentors[d.mentor_id]} />
        <div className="lb-doc-foot">
          <span>{FILE_KIND_LABEL[d.file_kind] ?? "File"} · {fileSizeLabel(d.file_size)}</span>
          <Button variant="primary" size="sm" onClick={get} aria-label={`Download ${d.title}`}><LansaIcon name="download" size={16} />Download</Button>
        </div>
      </div>
    </article>
  );
}

function Chips({ label, all, options, value, onPick }: { label: string; all: string; options: TopicOption[]; value: string | null; onPick: (v: string | null) => void }) {
  if (!options.length) return null;
  return (
    <div className="lb-facet">
      <span className="lb-facet-label" id={`lb-${label}`}>{label}</span>
      <div className="lb-chips" role="group" aria-labelledby={`lb-${label}`}>
        <button type="button" aria-pressed={!value} onClick={() => onPick(null)}>{all}</button>
        {options.map((o) => (
          <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onPick(value === o.id ? null : o.id)}>{o.label}</button>
        ))}
      </div>
    </div>
  );
}

export default function Resources() {
  const [params, setParams] = useSearchParams();
  const { progress, known } = useResourceProgress();
  const videosQuery = usePublishedVideos();
  const docsQuery = usePublishedDocuments();

  const q = params.get("q") ?? "";
  const kind = parseKind(params.get("type"));
  const industry = parseTopic(INDUSTRIES, params.get("industry"));
  const scenario = parseTopic(SCENARIOS, params.get("situation"));
  const filtered = !!q || !!kind || !!industry || !!scenario;

  const all = useMemo<Item[]>(() => {
    const videos: Item[] = ((videosQuery.data ?? []) as Video[]).map((v) => ({
      key: `video-${v.id}`, kind: "video", source: v.mentor_id ? "mentor" : "lansa", title: v.title, summary: v.transformation_promise || v.description,
      industry: parseTopic(INDUSTRIES, v.industry ?? null), scenario: parseTopic(SCENARIOS, v.scenario ?? null), mentorId: v.mentor_id, createdAt: v.created_at,
      keywords: [v.category, v.education_type, v.description].filter(Boolean).join(" "), video: v,
    }));
    const docs: Item[] = (docsQuery.data ?? []).map((d) => ({
      key: `doc-${d.id}`, kind: "document", source: "mentor", title: d.title, summary: d.description, industry: parseTopic(INDUSTRIES, d.industry),
      scenario: parseTopic(SCENARIOS, d.scenario), mentorId: d.mentor_id, createdAt: d.created_at, keywords: d.file_name, doc: d,
    }));
    return [...GUIDE_ITEMS, ...videos, ...docs];
  }, [videosQuery.data, docsQuery.data]);

  const mentorIds = useMemo(() => all.map((i) => i.mentorId).filter(Boolean) as string[], [all]);
  const { data: mentors = {} } = useMentorNames(mentorIds);

  const shown = useMemo(() => filterLibrary(all, { q, kind, industry, scenario }), [all, q, kind, industry, scenario]);
  const { lansa, mentors: community } = splitShelves(shown);
  const hasCommunity = all.some((i) => i.source === "mentor");
  const loadingMore = videosQuery.isLoading || docsQuery.isLoading;
  const failed = videosQuery.isError || docsQuery.isError;

  const completed = HOSPITALITY_RESOURCES.filter((r) => progress?.[r.slug]?.passed).length;
  const nextUp = known ? HOSPITALITY_RESOURCES.find((r) => !progress?.[r.slug]?.passed) : HOSPITALITY_RESOURCES[0];
  const countOf = (k: LibraryKind | null) => filterLibrary(all, { q, kind: k, industry, scenario }).length;

  const update = (patch: Record<string, string | null>) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const [k, val] of Object.entries(patch)) { if (val) next.set(k, val); else next.delete(k); }
      return next;
    }, { replace: true });
  const clear = () => update({ q: null, type: null, industry: null, situation: null });

  return (
    <PortalPageShell tightTop>
      <div className="cz rs lb w-full pb-6 pt-0 lg:pt-8">
        <section className="cz-hero rs-hero lb-hero">
          <div className="min-w-0">
            <p className="cz-eyebrow">LANSA Resources</p>
            <h1 className="cz-display">Walk in <strong>ready.</strong></h1>
            <p className="cz-lead">
              Guides, documents and videos for working life on Curaçao, from LANSA and from mentors and teachers.
              Search, or narrow it down by industry and situation.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {nextUp ? (
                <Button asChild size="lg" variant="primary">
                  <Link to={`/resources/${nextUp.slug}`}>{completed ? "Continue with the next guide" : "Start with the first guide"}<LansaIcon name="chevron" size={18} /></Link>
                </Button>
              ) : (
                <Button asChild size="lg" variant="primary">
                  <Link to="/certification">Get certified in Service<LansaIcon name="chevron" size={18} /></Link>
                </Button>
              )}
              <p className="lb-hero-progress">Guides completed <strong>{known ? completed : "–"}</strong>/{HOSPITALITY_RESOURCES.length}</p>
            </div>
          </div>
          <div className="rs-hero-photo"><img src={heroPhoto} alt="Three young hospitality professionals on a terrace by the sea" /></div>
        </section>

        <section className="lb-finder" aria-label="Find a resource">
          <div className="lb-finder-top">
            <label className="vd-search lb-search">
              <LansaIcon name="search" size={18} />
              <span className="sr-only">Search resources</span>
              <input type="search" placeholder="Search guides, documents and videos" value={q} onChange={(e) => update({ q: e.target.value || null })} />
            </label>
            <div className="lb-types" role="group" aria-label="Type">
              <button type="button" aria-pressed={!kind} onClick={() => update({ type: null })}>All<span>{countOf(null)}</span></button>
              {KINDS.map((k) => (
                <button key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => update({ type: kind === k.id ? null : k.id })}>{k.label}<span>{countOf(k.id)}</span></button>
              ))}
            </div>
          </div>
          <Chips label="Industry" all="All industries" options={usedTopics(INDUSTRIES, all, "industry", industry)} value={industry} onPick={(v) => update({ industry: v })} />
          <Chips label="Situation" all="Any situation" options={usedTopics(SCENARIOS, all, "scenario", scenario)} value={scenario} onPick={(v) => update({ situation: v })} />
          {filtered && (
            <p className="lb-result" role="status">
              <strong>{shown.length}</strong> {shown.length === 1 ? "result" : "results"}
              <button type="button" onClick={clear}>Clear filters</button>
            </p>
          )}
        </section>

        {failed && (
          <p className="lb-note" role="alert">
            Some mentor documents or videos could not be loaded.
            <button type="button" onClick={() => { videosQuery.refetch(); docsQuery.refetch(); }}>Try again</button>
          </p>
        )}

        {filtered && shown.length === 0 && !loadingMore ? (
          <IllustratedEmpty art="lost" title="Nothing matches yet" body="Try another word, or remove a filter to see more."
            action={<Button variant="primary" onClick={clear}>Clear filters</Button>} />
        ) : (
          <>
            {lansa.length > 0 && (
              <section className="lb-rec" aria-labelledby="lb-rec-title">
                <header className="lb-shelf-head">
                  <span className="lb-rec-mark"><LansaIcon name="certified" size={18} />Recommended by LANSA</span>
                  <h2 id="lb-rec-title" className="lb-shelf-title">Made and picked by the <strong>LANSA team</strong></h2>
                  <p>Visual guides with a short practice, and videos we stand behind.</p>
                </header>
                <div className={filtered ? "rs-grid" : "lb-row"}>
                  {lansa.map((item) => <Card key={item.key} item={item} progress={progress} mentors={mentors} />)}
                </div>
              </section>
            )}

            <section className="lb-community" aria-labelledby="lb-com-title" aria-busy={loadingMore}>
              <header className="lb-shelf-head">
                <h2 id="lb-com-title" className="lb-shelf-title">From <strong>mentors and teachers</strong></h2>
                <p>Documents to download and videos to watch, shared by approved mentors on LANSA.</p>
              </header>
              {loadingMore ? (
                <div className="rs-grid">{[0, 1, 2].map((i) => <div key={i} className="vd-skel lb-skel" />)}</div>
              ) : community.length > 0 ? (
                <div className="rs-grid">
                  {community.map((item) => <Card key={item.key} item={item} mentors={mentors} />)}
                </div>
              ) : (
                <div className="lb-quiet">
                  <span className="lb-quiet-icon"><LansaIcon name="connections" size={26} /></span>
                  <div>
                    <h3>{hasCommunity ? "Nothing from mentors matches these filters" : "Mentor resources will appear here"}</h3>
                    <p>{hasCommunity ? "Remove a filter to see everything mentors and teachers have shared." : "As soon as mentors and teachers share documents and videos, you will find them here, next to the LANSA guides."}</p>
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        <section className="rs-closing">
          <div>
            <p className="cz-eyebrow">Next step</p>
            <h2 className="cz-h2">Know it? <strong>Prove it.</strong></h2>
            <p className="cz-section-note">Pass the Service certification and a verified seal appears on your profile, where employers see it first.</p>
          </div>
          <Button asChild size="lg" variant="primary"><Link to="/certification">Go to Certification<LansaIcon name="chevron" size={18} /></Link></Button>
        </section>
      </div>
    </PortalPageShell>
  );
}
