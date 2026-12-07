/** Desktop employer sections that live on /employer-dashboard, chosen by ?tab= (older aliases keep working). */
export type EmployerDesktopTab = "overview" | "jobs" | "analytics" | "subscription";

export function resolveEmployerDesktopTab(params: URLSearchParams): EmployerDesktopTab {
  if (params.has("jobId")) return "jobs";
  const t = params.get("tab");
  if (t === "jobs" || t === "applications" || t === "job-listings") return "jobs";
  if (t === "analytics" || t === "insights") return "analytics";
  if (t === "subscription" || t === "plan" || t === "billing") return "subscription";
  return "overview";
}

export const employerTabPath = (tab: EmployerDesktopTab) =>
  tab === "overview" ? "/employer-dashboard" : `/employer-dashboard?tab=${tab}`;
