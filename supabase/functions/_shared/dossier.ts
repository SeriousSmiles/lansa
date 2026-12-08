/**
 * The candidate dossier: one compact, ready-made picture of a seeker for match insights.
 * Built from their profile, LANSA certifications and confirmed coach labels with plain code (no AI),
 * so an AI call only ever reads this short digest instead of every table.
 */
import { COACH_SIGNALS, SIGNAL_CONFIRM_AT, type CoachSignal } from "./mindSignals.ts";

type Row = Record<string, unknown>;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
/** Profile lists hold plain strings or objects with a name/title. */
const nameOf = (v: unknown, max = 40) =>
  typeof v === "string" ? str(v, max) : v && typeof v === "object" ? str((v as Row).name ?? (v as Row).title ?? (v as Row).language, max) : "";

/** Short stable fingerprint (not for security): tells whether a dossier or employer context changed. */
export function fingerprint(text: string): string {
  let a = 0x811c9dc5, b = 0x01000193;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b + c, 0x85ebca6b) >>> 0;
    b = (b ^ (b >>> 13)) >>> 0;
  }
  return a.toString(16).padStart(8, "0") + b.toString(16).padStart(8, "0");
}

export interface SignalRow { signal: string; mentions: number }
export interface Dossier {
  version: string;
  digest: string;
  facts: Row;
  mindset: Array<{ signal: CoachSignal; label: string }>;
  tags: string[];
}

/** Labels noticed often enough to count, strongest first. */
export function confirmedSignals(rows: SignalRow[]): Dossier["mindset"] {
  return rows
    .filter((r) => r.signal in COACH_SIGNALS && r.mentions >= SIGNAL_CONFIRM_AT)
    .sort((x, y) => y.mentions - x.mentions || x.signal.localeCompare(y.signal))
    .slice(0, 5)
    .map((r) => ({ signal: r.signal as CoachSignal, label: COACH_SIGNALS[r.signal as CoachSignal] }));
}

export function buildDossier(profile: Row | null, certs: Row[], signals: SignalRow[]): Dossier {
  const p = profile ?? {};
  // Coach labels are used only for members who chose to appear to employers.
  const mindset = p.visible_to_employers === true ? confirmedSignals(signals) : [];
  const skills = arr(p.skills).map((s) => nameOf(s)).filter(Boolean).slice(0, 20);
  const languages = arr(p.languages).map((l) => nameOf(l)).filter(Boolean).slice(0, 8);
  const experience = arr(p.experiences).slice(0, 6).map((e) => {
    const o = (e ?? {}) as Row;
    return [str(o.title, 80), str(o.subtitle, 80), str(o.period, 40)].filter(Boolean).join(", ");
  }).filter(Boolean);
  const education = arr(p.education).slice(0, 4).map((e) => {
    const o = (e ?? {}) as Row;
    return [str(o.title, 80), str(o.description, 80)].filter(Boolean).join(", ");
  }).filter(Boolean);
  const certifications = certs.map((c) => [str(c.sector, 30), str(c.level, 30)].filter(Boolean).join(" / ")).filter(Boolean).sort();
  const facts: Row = {
    first_name: str(p.name, 60).split(" ")[0] || null,
    headline: str(p.title, 120) || null,
    location: str(p.location, 80) || null,
    stage: str(p.professional_stage, 40) || null,
    industry: str(p.current_industry, 60) || null,
    years_of_experience: str(String(p.work_experience_years ?? ""), 20) || null,
    still_studying: p.still_studying === true,
    field_of_study: str(p.field_of_study, 80) || null,
    skills, languages, experience, education, certifications,
    goal: str(p.professional_goal, 300) || null,
    about: str(p.about_text, 500) || null,
  };
  const line = (label: string, v: unknown) => {
    const text = Array.isArray(v) ? v.join("; ") : v === true ? "yes" : typeof v === "string" ? v : "";
    return text ? `${label}: ${text}` : "";
  };
  const digest = [
    line("First name", facts.first_name), line("Headline", facts.headline), line("Location", facts.location),
    line("Stage", facts.stage), line("Industry", facts.industry), line("Years of experience", facts.years_of_experience),
    line("Still studying", facts.still_studying), line("Field of study", facts.field_of_study),
    line("Skills", skills), line("Languages", languages), line("Experience", experience), line("Education", education),
    line("LANSA certifications passed", certifications), line("Professional goal", facts.goal), line("About", facts.about),
    line("How they approach work", mindset.map((m) => m.label)),
  ].filter(Boolean).join("\n").slice(0, 4000);
  const tags = [...new Set([
    ...skills.map((s) => s.toLowerCase()),
    ...certs.map((c) => `cert:${str(c.sector, 30)}`).filter((t) => t !== "cert:"),
    ...mindset.map((m) => `mind:${m.signal}`),
    ...(facts.industry ? [`industry:${String(facts.industry).toLowerCase()}`] : []),
  ])].slice(0, 40);
  return { version: fingerprint(digest), digest, facts, mindset, tags };
}

/** The employer's side of a match: who they are and what they are hiring for right now. */
export function employerContext(org: Row | null, jobs: Row[]): { digest: string; version: string } {
  const o = org ?? {};
  const roles = jobs.slice(0, 5).map((j) => {
    const skills = arr(j.skills_required).map((s) => nameOf(s)).filter(Boolean).slice(0, 8).join(", ");
    return `- ${[str(j.title, 80), str(j.category, 40), str(String(j.job_type ?? "").replace(/_/g, " "), 20), str(j.location, 60)].filter(Boolean).join(", ")}${skills ? ` (needs: ${skills})` : ""}`;
  });
  const digest = [
    str(o.name, 80) && `Company: ${str(o.name, 80)}`,
    str(o.industry, 60) && `Industry: ${str(o.industry, 60)}`,
    str(o.size_range, 30) && `Size: ${str(o.size_range, 30)}`,
    str(o.location, 80) && `Location: ${str(o.location, 80)}`,
    str(o.description, 400) && `About: ${str(o.description, 400)}`,
    roles.length ? `Open roles:\n${roles.join("\n")}` : "Open roles: none posted",
  ].filter(Boolean).join("\n");
  return { digest, version: fingerprint(digest) };
}

/** Plain summary used when the AI is unavailable, so the employer still sees something true. */
export function fallbackSummary(d: Dossier): string {
  const f = d.facts as { first_name: string | null; skills: string[]; experience: string[]; certifications: string[] };
  const who = f.first_name || "This candidate";
  const parts = [
    f.skills.length ? `${who} lists ${f.skills.slice(0, 3).join(", ")} among their skills.` : `${who} has not listed skills yet.`,
    f.experience[0] ? `Their most recent experience: ${f.experience[0]}.` : "",
    f.certifications.length ? "They have passed a LANSA certification." : "",
  ];
  return parts.filter(Boolean).join(" ");
}
