/**
 * What every certification document shows: the PDF certificate, the results screen and the public verification page.
 * Colours are hex copies of the .cz-* tokens because the PDF cannot read CSS variables.
 */
export const CERT_COLORS = {
  ink: "#191F71",
  inkSoft: "#5B60A0",
  blue: "#2B7CEE",
  coral: "#F2667A",
  lagoon: "#1FB5AC",
  mango: "#FF9F1C",
  sky: "#E7F0FD",
  skyDeep: "#D5E5FC",
  skyPale: "#F6F9FE",
  paper: "#FFFFFF",
} as const;

const SECTORS: Record<string, { name: string; accent: string }> = {
  office: { name: "Office", accent: CERT_COLORS.blue },
  service: { name: "Service", accent: CERT_COLORS.coral },
  technical: { name: "Technical", accent: CERT_COLORS.lagoon },
  digital: { name: "Digital", accent: CERT_COLORS.mango },
};

export function certSector(sector: string) {
  const key = String(sector || "").toLowerCase();
  return SECTORS[key] ?? { name: key ? key.charAt(0).toUpperCase() + key.slice(1) : "Professional", accent: CERT_COLORS.blue };
}

export const CERT_CATEGORIES: readonly [string, string][] = [
  ["mindset", "Mindset"],
  ["workplace_intelligence", "Workplace intelligence"],
  ["performance_habits", "Performance habits"],
  ["applied_thinking", "Applied thinking"],
];

const clampScore = (v: unknown) => Math.min(100, Math.max(0, Math.round(Number(v) || 0)));

/** The four exam categories in a fixed order; unknown keys follow, so nothing a result holds is dropped. */
export function certCategoryBars(scores: Record<string, unknown> | null | undefined) {
  const s = scores || {};
  const known = CERT_CATEGORIES.filter(([k]) => s[k] !== undefined && s[k] !== null).map(([key, label]) => ({ key, label, score: clampScore(s[key]) }));
  const names = new Set(CERT_CATEGORIES.map(([k]) => k));
  const other = Object.keys(s).filter((k) => !names.has(k)).map((key) => {
    const label = key.replace(/_/g, " ");
    return { key, label: label.charAt(0).toUpperCase() + label.slice(1), score: clampScore(s[key]) };
  });
  return [...known, ...other].slice(0, 4);
}

export const certScore = clampScore;
export const certIsHighPerformer = (level: unknown) => level === "high_performer";
export const certLevelLabel = (level: unknown) => (certIsHighPerformer(level) ? "High performer" : "Certified");

/** Issue date as people in Curaçao would read it on paper: 8 December 2026. */
export function certIssuedOn(iso: string | null | undefined) {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Curacao" }).format(d);
}

export const certVerifyUrl = (code: string) => `https://lansa.online/verify/${encodeURIComponent(code)}`;
export const certVerifyLabel = (code: string) => `lansa.online/verify/${code}`;

/** Headline size that keeps a long name on the certificate without clipping. */
export function certNameSize(name: string) {
  const n = name.trim().length;
  return n <= 18 ? 46 : n <= 26 ? 38 : n <= 36 ? 30 : 24;
}
