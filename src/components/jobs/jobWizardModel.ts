/**
 * Rules for the "Post a job" steps: order, what each step needs before moving
 * on, the pay wording shown in the preview and the locally kept draft.
 * Stored values (audience keys, job types) stay exactly what jobPostingService expects.
 */
import type { JobFormData } from "@/services/jobPostingService";
import { JOB_CATEGORIES } from "./jobEditModel";

export type WizardStepId = "audience" | "role" | "offer" | "details" | "publish";

export const WIZARD_STEPS: Array<{ id: WizardStepId; label: string; title: string; description: string }> = [
  { id: "audience", label: "Audience", title: "Who is this job for?", description: "Pick everyone who could be a good fit. Your job is shown to these groups." },
  { id: "role", label: "The role", title: "Tell us about the role", description: "The basics candidates look at first." },
  { id: "offer", label: "The offer", title: "What do you offer?", description: "Pay and perks are optional, but jobs that show them get more attention." },
  { id: "details", label: "Details", title: "Describe the work", description: "Say what the day looks like and what someone needs to do it well." },
  { id: "publish", label: "Publish", title: "Check it and publish", description: "Add a photo if you like, then look it over one last time." },
];

export const AUDIENCES: Array<{ value: string; label: string; hint: string }> = [
  { value: "student", label: "Students", hint: "Studying now and open to internships or a first job" },
  { value: "job_seeker", label: "Job seekers", hint: "Actively looking for their next role" },
  { value: "freelancer", label: "Freelancers", hint: "Independent professionals for projects and contracts" },
  { value: "entrepreneur", label: "Entrepreneurs", hint: "People building a business of their own" },
  { value: "visionary", label: "Visionaries", hint: "Big-picture thinkers with ideas to grow" },
];

/** "Temporary" is offered when creating and is saved as Contract by jobPostingService. */
export const WIZARD_JOB_TYPES = ["Full-time", "Part-time", "Contract", "Temporary", "Internship"];
export const WIZARD_WORK_TYPES = ["On-site", "Hybrid", "Remote"];
export const WIZARD_EXPERIENCE = ["Entry Level", "Mid Level", "Senior Level", "Executive"];
export const WIZARD_CURRENCIES = ["XCG", "USD", "EUR", "GBP", "CAD", "AUD"];
export const WIZARD_CATEGORIES = JOB_CATEGORIES;
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

export function emptyJobForm(initial: Partial<JobFormData> = {}): JobFormData {
  return {
    title: initial.title || "",
    location: initial.location || "",
    jobType: initial.jobType || "",
    workType: initial.workType || "",
    salaryMin: initial.salaryMin || "",
    salaryMax: initial.salaryMax || "",
    currency: initial.currency || "XCG",
    description: initial.description || "",
    requirements: initial.requirements || [],
    benefits: initial.benefits || [],
    skills: initial.skills || [],
    experienceLevel: initial.experienceLevel || "",
    isRemote: initial.isRemote || false,
    isActive: initial.isActive !== undefined ? initial.isActive : true,
    targetUserTypes: initial.targetUserTypes || [],
    category: initial.category || "",
    expiresAt: initial.expiresAt || undefined,
    jobImage: null,
    jobImageUrl: initial.jobImageUrl || "",
  };
}

/** What a step still needs, keyed by field. Empty object means the step is complete. */
export function stepErrors(id: WizardStepId, d: JobFormData): Record<string, string> {
  const e: Record<string, string> = {};
  if (id === "audience") {
    if (d.targetUserTypes.length === 0) e.targetUserTypes = "Choose at least one group";
  } else if (id === "role") {
    if (!d.title.trim()) e.title = "Add a job title";
    else if (d.title.trim().length > 150) e.title = "Keep the title under 150 characters";
    if (!d.category) e.category = "Choose a category";
    if (!d.jobType) e.jobType = "Choose a job type";
    if (!d.location.trim()) e.location = "Add a location";
  } else if (id === "offer") {
    const min = Number(d.salaryMin), max = Number(d.salaryMax);
    if ((d.salaryMin && (!Number.isFinite(min) || min < 0)) || (d.salaryMax && (!Number.isFinite(max) || max < 0))) e.salary = "Use positive numbers for pay";
    else if (d.salaryMin && d.salaryMax && min > max) e.salary = "The minimum is higher than the maximum";
  } else if (id === "details") {
    if (!d.description.trim()) e.description = "Add a description";
    if (d.requirements.length === 0 && d.skills.length === 0) e.skills = "Add at least one skill or requirement";
  }
  return e;
}

export const isStepComplete = (id: WizardStepId, d: JobFormData) => Object.keys(stepErrors(id, d)).length === 0;

/** Index of the first step that still needs something, or -1 when the job can be published. */
export function firstIncompleteStep(d: JobFormData): number {
  return WIZARD_STEPS.findIndex((s) => !isStepComplete(s.id, d));
}

/** Pay as shown in the preview; null when no pay was entered. */
export function payLabel(d: Pick<JobFormData, "salaryMin" | "salaryMax" | "currency">): string | null {
  const fmt = (v: string) => { const n = Number(v); return Number.isFinite(n) ? n.toLocaleString("en-US") : v; };
  if (d.salaryMin && d.salaryMax) return `${d.currency} ${fmt(d.salaryMin)} to ${fmt(d.salaryMax)}`;
  if (d.salaryMin) return `From ${d.currency} ${fmt(d.salaryMin)}`;
  if (d.salaryMax) return `Up to ${d.currency} ${fmt(d.salaryMax)}`;
  return null;
}

/** Adds a trimmed entry once (case-insensitive); returns the same list when nothing changes. */
export function addEntry(list: string[], raw: string): string[] {
  const v = raw.trim().replace(/,+$/, "").trim();
  if (!v || list.some((x) => x.toLowerCase() === v.toLowerCase())) return list;
  return [...list, v];
}

export const draftKey = (userId: string, organizationId: string) => `lansa:job-draft:${userId}:${organizationId}`;

/** A draft keeps typed details only: never the photo file, and only while something was entered. */
export function toDraft(d: JobFormData, step: number): string | null {
  const { jobImage: _file, jobImageUrl: _url, ...rest } = d;
  const touched = !!(rest.title || rest.location || rest.description || rest.category || rest.jobType || rest.salaryMin || rest.salaryMax
    || rest.targetUserTypes.length || rest.skills.length || rest.requirements.length || rest.benefits.length);
  return touched ? JSON.stringify({ v: 1, step, data: rest }) : null;
}

export function fromDraft(raw: string | null): { data: JobFormData; step: number } | null {
  if (!raw) return null;
  try {
    const p = JSON.parse(raw);
    if (p?.v !== 1 || typeof p.data !== "object" || !p.data) return null;
    const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
    const data = emptyJobForm({ ...p.data, requirements: list(p.data.requirements), benefits: list(p.data.benefits), skills: list(p.data.skills), targetUserTypes: list(p.data.targetUserTypes), jobImageUrl: "" });
    const step = Math.min(Math.max(Number(p.step) || 0, 0), WIZARD_STEPS.length - 1);
    const firstGap = firstIncompleteStep(data);
    return { data, step: firstGap === -1 ? step : Math.min(step, firstGap) };
  } catch { return null; }
}
