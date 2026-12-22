/** One canonical CV shape; missing biography stays missing, never synthesized. */
export function cvText(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const text = value.replace(/\r\n?/g, "\n").trim();
  return text && !/^(null|undefined|n\/?a|none|not (provided|found|available))\.?$/i.test(text) ? text : undefined;
}
function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
const BIO_KEYS = ["summary", "bio", "biography", "aboutMe", "about_me", "about", "profile_summary", "personalProfile", "personalStatement", "professionalSummary", "objective", "introduction"];
export function normalizeCVExtraction(value: unknown) {
  const root = record(value);
  const person = record(root.personalInfo);
  const firstText = (...values: unknown[]) => values.map(cvText).find(Boolean);
  const summary = firstText(...BIO_KEYS.map(key => person[key]), ...BIO_KEYS.map(key => root[key]));
  return {
    personalInfo: {
      name: firstText(person.name, root.name),
      title: firstText(person.title, root.title),
      summary,
      email: firstText(person.email, record(root.contact).email),
      phone: firstText(person.phone, record(root.contact).phone),
      location: firstText(person.location, record(root.contact).location),
    },
    skills: Array.isArray(root.skills) ? root.skills.filter((s): s is string => typeof s === "string" && !!s.trim()) : [],
    experience: Array.isArray(root.experience) ? root.experience.map(record).map(e => ({ title: cvText(e.title) ?? "", company: cvText(e.company) ?? "", duration: cvText(e.duration) ?? "", description: cvText(e.description) ?? "" })) : [],
    education: Array.isArray(root.education) ? root.education.map(record).map(e => ({ degree: cvText(e.degree) ?? "", institution: cvText(e.institution) ?? "", year: cvText(e.year) ?? "" })) : [],
  };
}
