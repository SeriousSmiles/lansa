import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Check, Mail, MapPin, Phone, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CertSeals } from "@/components/common/CertSeals";
import { CERT_SECTOR_LABEL } from "@/components/common/certSealModel";
import { fetchCertPasses } from "@/services/certSealService";
import { extractSharedUserId, type SharedProfileData } from "@/hooks/useSharedProfileData";
import lansaIcon from "@/assets/lansa-icon-brand.svg";

const LEVELS = ["Beginner", "Elementary", "Intermediate", "Advanced", "Native"];
const years = (a?: number, b?: number | null) => (a ? `${a} – ${b === null || b === undefined ? "Present" : b}` : "");
const monthYear = (value?: string | null) => {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
};
const initialsOf = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");

/** Top bar shared by the public profile and its loading / not-found states. */
export function PublicProfileBar() {
  return (
    <header className="pp-bar">
      <div className="pp-wrap">
        <Link to="/" className="pp-brand"><img src={lansaIcon} alt="" width={28} height={28} /><span>LANSA</span></Link>
        <nav aria-label="Account">
          <Button asChild variant="ghost" size="sm" className="rounded-full font-urbanist font-bold"><Link to="/login">Sign in</Link></Button>
          <Button asChild size="sm" className="px-5"><Link to="/signup">Join LANSA</Link></Button>
        </nav>
      </div>
    </header>
  );
}

function Section({ title, tone = "blue", children }: { title: string; tone?: string; children: ReactNode }) {
  return <section className="pp-section" data-tone={tone}><h2>{title}</h2>{children}</section>;
}

/** Public, read-only profile at /profile/share/:id. Shows only what the member chose to publish. */
export function SharedProfileContainer({ profileData: p, urlParam }: { profileData: SharedProfileData; urlParam: string | undefined }) {
  const userId = extractSharedUserId(urlParam);
  // One badge per passed LANSA exam; people without a certification get none.
  const { data: passes = [] } = useQuery({ queryKey: ["public-cert-passes", userId], queryFn: () => fetchCertPasses(userId!), enabled: !!userId, staleTime: 5 * 60_000 });
  const [copied, setCopied] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);

  const name = p.userName?.trim() || "LANSA member";
  const [first, ...rest] = name.split(/\s+/);
  const skills = p.userSkills.filter((s, i, all) => s?.trim() && all.findIndex((o) => o.trim().toLowerCase() === s.trim().toLowerCase()) === i);
  const showPhoto = !!p.profileImage && !photoFailed;

  const share = async () => {
    const url = `https://lansa.online/profile/share/${urlParam ?? ""}`;
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) { await navigator.share({ title: `${name} on LANSA`, url }); return; }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch { /* the visitor dismissed the share sheet */ }
  };

  return (
    <div className="seeker-theme pp-page">
      <PublicProfileBar />
      <main className="pp-wrap">
        <header className="pp-hero">
          <div className="pp-photo-wrap">
            <div className="pp-photo">
              {showPhoto ? <img src={p.profileImage} alt={`Portrait of ${name}`} onError={() => setPhotoFailed(true)} /> : <span aria-hidden="true">{initialsOf(name)}</span>}
            </div>
            {passes.length > 0 && <div className="pp-photo-seals"><CertSeals seals={passes.map((x) => x.sector)} size={34} /><span>LANSA certified</span></div>}
          </div>

          <div className="pp-identity">
            <p className="pp-eyebrow">{passes.length > 0 ? "LANSA certified professional" : "Professional profile"}</p>
            <h1><span>{first}</span>{rest.length > 0 && <> <strong>{rest.join(" ")}</strong></>}</h1>
            {(p.userTitle || p.role) && <p className="pp-title">{p.userTitle || p.role}</p>}
            {p.location && <p className="pp-location"><MapPin size={16} aria-hidden="true" />{p.location}</p>}

            <div className="pp-actions">
              {p.userEmail && <Button asChild><a href={`mailto:${p.userEmail}`}><Mail size={16} />Email {first}</a></Button>}
              {p.phoneNumber && <Button asChild variant="pill-white"><a href={`tel:${p.phoneNumber.replace(/[^\d+]/g, "")}`}><Phone size={16} />{p.phoneNumber}</a></Button>}
              <Button variant="pill-white" onClick={share} aria-live="polite">{copied ? <><Check size={16} />Link copied</> : <><Share2 size={16} />Share profile</>}</Button>
            </div>

            {passes.length > 0 && (
              <div className="pp-certs" aria-label="LANSA certification achievements">
                <h2>Certification achievements</h2>
                <ul>
                  {passes.map((x) => (
                    <li key={x.sector}>
                      <CertSeals seals={[x.sector]} size={36} />
                      <span>{CERT_SECTOR_LABEL[x.sector]}<small>{x.date ? `Exam passed ${monthYear(x.date)}` : "Exam passed"}</small></span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </header>

        <div className="pp-body">
          <div className="pp-main">
            {p.aboutText && <Section title="About"><p className="pp-prose">{p.aboutText}</p></Section>}

            {p.experiences.length > 0 && (
              <Section title="Experience" tone="blue">
                <ol className="pp-timeline">
                  {p.experiences.map((e, i) => (
                    <li key={e.id || i}><h3>{e.title}</h3>{years(e.startYear, e.endYear) && <small>{years(e.startYear, e.endYear)}</small>}{e.description && <p>{e.description}</p>}</li>
                  ))}
                </ol>
              </Section>
            )}

            {p.educationItems.length > 0 && (
              <Section title="Education" tone="lagoon">
                <ol className="pp-timeline">
                  {p.educationItems.map((e, i) => (
                    <li key={e.id || i}><h3>{e.title}</h3>{years(e.startYear, e.endYear) && <small>{years(e.startYear, e.endYear)}</small>}{e.description && <p>{e.description}</p>}</li>
                  ))}
                </ol>
              </Section>
            )}

            {p.achievements.length > 0 && (
              <Section title="Achievements" tone="mango">
                <ul className="pp-entries">
                  {p.achievements.map((a, i) => (
                    <li key={a.id || i}>
                      <h3>{a.title}{a.is_featured && <em>Featured</em>}</h3>
                      <small>{[a.organization, monthYear(a.date_achieved)].filter(Boolean).join(" · ")}</small>
                      {a.description && <p>{a.description}</p>}
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {p.certifications.length > 0 && (
              <Section title="Courses and credentials" tone="coral">
                <ul className="pp-entries">
                  {p.certifications.map((c, i) => (
                    <li key={c.id || i}>
                      <h3>{c.title}</h3>
                      <small>{[c.issuer, monthYear(c.issue_date), c.credential_id && `Credential ID ${c.credential_id}`].filter(Boolean).join(" · ")}</small>
                      {c.description && <p>{c.description}</p>}
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {!p.aboutText && !p.experiences.length && !p.educationItems.length && !p.achievements.length && !p.certifications.length && (
              <p className="pp-quiet">{first} has not added a story, experience or education yet.</p>
            )}
          </div>

          <aside className="pp-aside">
            {skills.length > 0 && <Section title="Skills"><ul className="pp-chips">{skills.map((s) => <li key={s}>{s}</li>)}</ul></Section>}

            {p.languages.length > 0 && (
              <Section title="Languages">
                <ul className="pp-languages">
                  {p.languages.map((l, i) => {
                    const level = Math.min(5, Math.max(1, Number(l.level) || 1));
                    return (
                      <li key={l.id || i}>
                        <span>{l.name}<small>{LEVELS[level - 1]}</small></span>
                        <span className="pp-meter" role="img" aria-label={`${LEVELS[level - 1]}, level ${level} of 5`}>{LEVELS.map((_, n) => <i key={n} data-on={n < level} />)}</span>
                      </li>
                    );
                  })}
                </ul>
              </Section>
            )}

            {p.professionalGoal && <Section title="Professional goal"><p className="pp-prose">{p.professionalGoal}</p></Section>}
            {p.biggestChallenge && <Section title="Working on"><p className="pp-prose">{p.biggestChallenge}</p></Section>}
          </aside>
        </div>
      </main>

      <footer className="pp-footer">
        <div className="pp-wrap">
          <div>
            <h2><span>Your work deserves</span> <strong>a profile like this.</strong></h2>
            <p>Build yours on LANSA, earn certification badges and get found by employers in Curaçao.</p>
          </div>
          <Button asChild variant="pill-white" size="lg"><Link to="/signup">Create your profile</Link></Button>
        </div>
        <p className="pp-legal">© {new Date().getFullYear()} Lansa N.V.</p>
      </footer>
    </div>
  );
}
