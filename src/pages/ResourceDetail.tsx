import { useState } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { PortalPageShell } from "@/components/dashboard/portal/PortalPageShell";
import { Button } from "@/components/ui/button";
import { LansaIcon } from "@/components/common/LansaIcon";
import { HOSPITALITY_RESOURCES, getPillar, getResource } from "@/lib/resources/hospitalityResources";
import { RESOURCE_COVERS, resourcePdfHref } from "@/components/resources/resourceCovers";
import { ResourceSections } from "@/components/resources/ResourceBlocks";
import { ResourcePractice } from "@/components/resources/ResourcePractice";
import { useResourceProgress } from "@/components/resources/useResourceProgress";

export default function ResourceDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const resource = getResource(slug);
  const { progress, save } = useResourceProgress();
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  if (!resource) return <Navigate to="/resources" replace />;

  const pillar = getPillar(resource.pillar)!;
  const practising = params.get("view") === "practice";
  const mine = progress?.[resource.slug] ?? null;
  const setView = (view: "guide" | "practice") => {
    const next = new URLSearchParams(params);
    if (view === "practice") next.set("view", "practice"); else next.delete("view");
    setParams(next);
    window.scrollTo({ top: 0 });
  };
  const index = HOSPITALITY_RESOURCES.findIndex((r) => r.slug === resource.slug);
  const nextResource = HOSPITALITY_RESOURCES.slice(index + 1).concat(HOSPITALITY_RESOURCES.slice(0, index)).find((r) => !progress?.[r.slug]?.passed) ?? null;

  const finish = (score: number, total: number) => {
    setSaveState("saving");
    save.mutate({ slug: resource.slug, score, total }, { onSuccess: () => setSaveState("saved"), onError: () => setSaveState("error") });
  };

  return (
    <PortalPageShell tightTop>
      <div className="cz rs rs-detail w-full pb-6 pt-0 lg:pt-8" data-tone={pillar.tone}>
        <header className="rs-dhero">
          <img src={RESOURCE_COVERS[resource.slug]} alt="" />
          <div className="rs-dhero-inner">
            <Link to="/resources" className="rs-back"><LansaIcon name="back" size={18} />All resources</Link>
            <p className="rs-dhero-eyebrow">Hospitality · {pillar.label}</p>
            <h1 className="rs-dhero-title">{resource.title}</h1>
            <p className="rs-dhero-kicker">{resource.kicker}</p>
            <div className="rs-dhero-actions">
              <Button size="lg" variant="pill-white" onClick={() => setView(practising ? "guide" : "practice")}>
                <LansaIcon name={practising ? "learn" : "practice"} size={18} />{practising ? "Read the guide" : mine?.passed ? "Practise again" : "Start practice"}
              </Button>
              <Button asChild size="lg" variant="outline" className="rs-ghost">
                <a href={resourcePdfHref(resource.slug)} download={`lansa-${resource.slug}.pdf`}><LansaIcon name="download" size={18} />Download PDF</a>
              </Button>
            </div>
          </div>
        </header>

        <div className="rs-seg" role="tablist" aria-label="Guide or practice">
          <button type="button" role="tab" aria-selected={!practising} onClick={() => setView("guide")}><LansaIcon name="learn" size={18} />Guide</button>
          <button type="button" role="tab" aria-selected={practising} onClick={() => setView("practice")}>
            <LansaIcon name="practice" size={18} />Practice{mine?.passed && <span className="rs-seg-done"><LansaIcon name="check" size={12} strokeWidth={3.2} /></span>}
          </button>
        </div>

        <div className="rs-layout">
          <main className="min-w-0">
            {practising ? (
              <ResourcePractice
                key={resource.slug}
                exercise={resource.exercise}
                best={mine}
                onFinish={finish}
                saveState={saveState}
                onBackToGuide={() => setView("guide")}
                next={nextResource ? { title: nextResource.title, onOpen: () => navigate(`/resources/${nextResource.slug}`) } : null}
              />
            ) : (
              <>
                <p className="rs-summary">{resource.summary}</p>
                <ul className="rs-takeaways" aria-label="After this guide you can">
                  {resource.takeaways.map((t, i) => <li key={t}><span aria-hidden>{i + 1}</span>{t}</li>)}
                </ul>
                <ResourceSections sections={resource.sections} />
                {resource.note && <p className="rs-note">{resource.note}</p>}
                <div className="rs-cta">
                  <div>
                    <p className="rs-cta-eyebrow">Now practise it · {resource.exercise.minutes} minutes</p>
                    <h2>{resource.exercise.title}</h2>
                    <p>{resource.exercise.intro}</p>
                  </div>
                  <Button size="lg" variant="pill-white" onClick={() => setView("practice")}>{mine?.passed ? "Practise again" : "Start practice"}<LansaIcon name="chevron" size={18} /></Button>
                </div>
              </>
            )}
          </main>

          <aside className="rs-side" aria-label="About this resource">
            <div className="rs-side-card">
              <ul className="rs-side-meta">
                <li><LansaIcon name="learn" size={18} /><span><strong>{resource.readMinutes} min</strong> guide</span></li>
                <li><LansaIcon name="practice" size={18} /><span><strong>{resource.exercise.minutes} min</strong> practice</span></li>
                <li>
                  <LansaIcon name="certified" size={18} />
                  <span>{mine?.passed ? <strong>Completed</strong> : mine ? <>Best so far <strong>{mine.best_score} of {mine.total}</strong></> : "Not practised yet"}</span>
                </li>
              </ul>
              {!practising && resource.sections.length > 1 && (
                <ol className="rs-toc">
                  {resource.sections.map((s, i) => <li key={s.title}><a href={`#section-${i + 1}`}>{s.title}</a></li>)}
                </ol>
              )}
            </div>
            <Link to="/certification" className="rs-side-cert">
              <LansaIcon name="certified" size={22} />
              <span><strong>Ready to prove it?</strong>Take the Service certification and earn a verified seal.</span>
            </Link>
          </aside>
        </div>
      </div>
    </PortalPageShell>
  );
}
