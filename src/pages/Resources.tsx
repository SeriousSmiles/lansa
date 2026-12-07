import { Link, useSearchParams } from "react-router-dom";
import { PortalPageShell } from "@/components/dashboard/portal/PortalPageShell";
import { Button } from "@/components/ui/button";
import { LansaIcon } from "@/components/common/LansaIcon";
import { HOSPITALITY_RESOURCES, PILLARS, getPillar } from "@/lib/resources/hospitalityResources";
import { RESOURCE_COVERS } from "@/components/resources/resourceCovers";
import { useResourceProgress } from "@/components/resources/useResourceProgress";
import heroPhoto from "@/assets/resources/hub-hero.jpg";

export default function Resources() {
  const [params, setParams] = useSearchParams();
  const active = getPillar(params.get("pillar"));
  const { progress, known } = useResourceProgress();
  const completed = HOSPITALITY_RESOURCES.filter((r) => progress?.[r.slug]?.passed).length;
  const nextUp = known ? HOSPITALITY_RESOURCES.find((r) => !progress?.[r.slug]?.passed) : HOSPITALITY_RESOURCES[0];
  const pillars = active ? [active] : PILLARS;

  const choose = (id: string | null) => {
    const next = new URLSearchParams(params);
    if (id) next.set("pillar", id); else next.delete("pillar");
    setParams(next, { replace: true });
  };

  return (
    <PortalPageShell tightTop>
      <div className="cz rs w-full pb-6 pt-0 lg:pt-8">
        <section className="cz-hero rs-hero">
          <div className="min-w-0">
            <p className="cz-eyebrow">LANSA Resources · Hospitality</p>
            <h1 className="cz-display">Walk in <strong>ready.</strong></h1>
            <p className="cz-lead">
              Short visual guides and three-minute practices for Curaçao's hotels, restaurants, bars and beach clubs.
              Read it, try it, and show up to your first shift knowing what to do.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              {nextUp ? (
                <Button asChild size="lg" variant="primary">
                  <Link to={`/resources/${nextUp.slug}`}>{completed ? "Continue with the next guide" : "Start with the first guide"}<LansaIcon name="chevron" size={18} /></Link>
                </Button>
              ) : (
                <Button asChild size="lg" variant="primary">
                  <Link to="/certification">Get certified in Service<LansaIcon name="chevron" size={18} /></Link>
                </Button>
              )}
            </div>
            <dl className="cz-hero-stats">
              <div><dt>Guides</dt><dd>{HOSPITALITY_RESOURCES.length}</dd></div>
              <div><dt>Practices</dt><dd>{HOSPITALITY_RESOURCES.length}</dd></div>
              <div><dt>Completed</dt><dd>{known ? completed : "–"}<span>/{HOSPITALITY_RESOURCES.length}</span></dd></div>
            </dl>
          </div>
          <div className="rs-hero-photo"><img src={heroPhoto} alt="Three young hospitality professionals on a terrace by the sea" /></div>
        </section>

        <nav className="rs-filter" aria-label="Topics">
          <button type="button" aria-pressed={!active} onClick={() => choose(null)}>All topics</button>
          {PILLARS.map((p) => (
            <button key={p.id} type="button" data-tone={p.tone} aria-pressed={active?.id === p.id} onClick={() => choose(p.id)}>{p.label}</button>
          ))}
        </nav>

        {pillars.map((pillar) => (
          <section key={pillar.id} className="rs-group" data-tone={pillar.tone} aria-labelledby={`pillar-${pillar.id}`}>
            <header className="rs-group-head">
              <h2 id={`pillar-${pillar.id}`} className="rs-group-title">{pillar.label}</h2>
              <p>{pillar.blurb}</p>
            </header>
            <div className="rs-grid">
              {HOSPITALITY_RESOURCES.filter((r) => r.pillar === pillar.id).map((r) => {
                const mine = progress?.[r.slug];
                return (
                  <Link key={r.slug} to={`/resources/${r.slug}`} className="rs-card">
                    <div className="rs-card-cover">
                      <img src={RESOURCE_COVERS[r.slug]} alt="" loading="lazy" />
                      {mine?.passed && <span className="rs-card-done"><LansaIcon name="check" size={14} strokeWidth={3} />Completed</span>}
                    </div>
                    <div className="rs-card-body">
                      <h3>{r.title}</h3>
                      <p>{r.kicker}</p>
                      <ul className="rs-card-meta">
                        <li><LansaIcon name="learn" size={16} />{r.readMinutes} min guide</li>
                        <li><LansaIcon name="practice" size={16} />{r.exercise.minutes} min practice</li>
                        <li><LansaIcon name="download" size={16} />PDF</li>
                      </ul>
                      {mine && !mine.passed && <span className="rs-card-best">Best so far {mine.best_score} of {mine.total}</span>}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}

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
