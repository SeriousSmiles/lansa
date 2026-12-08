import { useState, type ReactNode } from "react";
import { Check, Mail, MapPin, Phone, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CertSeals } from "@/components/common/CertSeals";
import { CERT_SECTOR_LABEL, type CertSector } from "@/components/common/certSealModel";

export interface CertPass { sector: CertSector; date: string | null }
interface DatedEntry { id?: string; title: string; description?: string; startYear?: number; endYear?: number | null }
/** Everything the read-only profile shows, in one shape for the public page and the owner's preview. */
export interface ProfileDocumentData {
  name: string;
  title?: string;
  location?: string;
  photo?: string;
  email?: string;
  phone?: string;
  about?: string;
  experiences: DatedEntry[];
  education: DatedEntry[];
  achievements: { id?: string; title: string; description?: string; organization?: string; date?: string; featured?: boolean }[];
  credentials: { id?: string; title: string; issuer?: string; issue_date?: string; credential_id?: string; description?: string }[];
  skills: string[];
  languages: { id?: string; name: string; level: number }[];
  goal?: string;
  workingOn?: string;
}

const LEVELS = ["Beginner", "Elementary", "Intermediate", "Advanced", "Native"];
const years = (a?: number, b?: number | null) => (a ? `${a} – ${b === null || b === undefined ? "Present" : b}` : "");
export const monthYear = (value?: string | null) => {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
};
export const initialsOf = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");

function Section({ title, tone = "blue", children }: { title: string; tone?: string; children: ReactNode }) {
  return <section className="pp-section" data-tone={tone}><h2>{title}</h2>{children}</section>;
}

/** One row per passed LANSA exam with its seal and pass date. Renders nothing without a pass. */
export function CertAchievements({ passes }: { passes: readonly CertPass[] }) {
  if (!passes.length) return null;
  return (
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
  );
}

/** The read-only profile: photo, identity, badges and every published section. */
export function ProfileDocument({ data: p, passes, shareUrl, emptyNote }: { data: ProfileDocumentData; passes: readonly CertPass[]; shareUrl?: string; emptyNote?: ReactNode }) {
  const [copied, setCopied] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);

  const name = p.name?.trim() || "LANSA member";
  const [first, ...rest] = name.split(/\s+/);
  const skills = p.skills.filter((s, i, all) => s?.trim() && all.findIndex((o) => o.trim().toLowerCase() === s.trim().toLowerCase()) === i);
  const showPhoto = !!p.photo && !photoFailed;
  const nothing = !p.about && !p.experiences.length && !p.education.length && !p.achievements.length && !p.credentials.length;

  const share = async () => {
    if (!shareUrl) return;
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) { await navigator.share({ title: `${name} on LANSA`, url: shareUrl }); return; }
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch { /* the visitor dismissed the share sheet */ }
  };

  return (
    <>
      <header className="pp-hero">
        <div className="pp-photo-wrap">
          <div className="pp-photo">
            {showPhoto ? <img src={p.photo} alt={`Portrait of ${name}`} onError={() => setPhotoFailed(true)} /> : <span aria-hidden="true">{initialsOf(name)}</span>}
          </div>
          {passes.length > 0 && <div className="pp-photo-seals"><CertSeals seals={passes.map((x) => x.sector)} size={34} /><span>LANSA certified</span></div>}
        </div>

        <div className="pp-identity">
          <p className="pp-eyebrow">{passes.length > 0 ? "LANSA certified professional" : "Professional profile"}</p>
          <h1><span>{first}</span>{rest.length > 0 && <> <strong>{rest.join(" ")}</strong></>}</h1>
          {p.title && <p className="pp-title">{p.title}</p>}
          {p.location && <p className="pp-location"><MapPin size={16} aria-hidden="true" />{p.location}</p>}

          <div className="pp-actions">
            {p.email && <Button asChild><a href={`mailto:${p.email}`}><Mail size={16} />Email {first}</a></Button>}
            {p.phone && <Button asChild variant="pill-white"><a href={`tel:${p.phone.replace(/[^\d+]/g, "")}`}><Phone size={16} />{p.phone}</a></Button>}
            {shareUrl && <Button variant="pill-white" onClick={share} aria-live="polite">{copied ? <><Check size={16} />Link copied</> : <><Share2 size={16} />Share profile</>}</Button>}
          </div>

          <CertAchievements passes={passes} />
        </div>
      </header>

      <div className="pp-body">
        <div className="pp-main">
          {p.about && <Section title="About"><p className="pp-prose">{p.about}</p></Section>}

          {p.experiences.length > 0 && (
            <Section title="Experience" tone="blue">
              <ol className="pp-timeline">
                {p.experiences.map((e, i) => (
                  <li key={e.id || i}><h3>{e.title}</h3>{years(e.startYear, e.endYear) && <small>{years(e.startYear, e.endYear)}</small>}{e.description && <p>{e.description}</p>}</li>
                ))}
              </ol>
            </Section>
          )}

          {p.education.length > 0 && (
            <Section title="Education" tone="lagoon">
              <ol className="pp-timeline">
                {p.education.map((e, i) => (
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
                    <h3>{a.title}{a.featured && <em>Featured</em>}</h3>
                    <small>{[a.organization, monthYear(a.date)].filter(Boolean).join(" · ")}</small>
                    {a.description && <p>{a.description}</p>}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {p.credentials.length > 0 && (
            <Section title="Courses and credentials" tone="coral">
              <ul className="pp-entries">
                {p.credentials.map((c, i) => (
                  <li key={c.id || i}>
                    <h3>{c.title}</h3>
                    <small>{[c.issuer, monthYear(c.issue_date), c.credential_id && `Credential ID ${c.credential_id}`].filter(Boolean).join(" · ")}</small>
                    {c.description && <p>{c.description}</p>}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {nothing && (emptyNote ?? <p className="pp-quiet">{first} has not added a story, experience or education yet.</p>)}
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

          {p.goal && <Section title="Professional goal"><p className="pp-prose">{p.goal}</p></Section>}
          {p.workingOn && <Section title="Working on"><p className="pp-prose">{p.workingOn}</p></Section>}
        </aside>
      </div>
    </>
  );
}
