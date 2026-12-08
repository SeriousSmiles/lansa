/** Public pricing rules (owner-set, in XCG). The Pricing page and its interactive tools read only from here. */
export type Audience = "talent" | "employer" | "mentor";
export const AUDIENCES: readonly Audience[] = ["talent", "employer", "mentor"];

/** Reads ?audience=, accepting the older pro/biz links. */
export function audienceFromParam(value: string | null | undefined): Audience {
  if (value === "employer" || value === "biz") return "employer";
  if (value === "mentor") return "mentor";
  return "talent";
}

export const xcg = (amount: number) => `XCG ${Math.round(amount).toLocaleString("en-US")}`;

/* ── People looking for work: everything is free; certification is free for now (usual fee below). ── */
export const CERTIFICATION_USUAL_FEE = 25;
export const CERTIFICATION_FEE_NOW = 0;

export type TalentItem = { key: string; label: string; detail: string; price: number; usualPrice?: number };
export const TALENT_ITEMS: readonly TalentItem[] = [
  { key: "profile", label: "Professional profile", detail: "Built with AI help, ready to share", price: 0 },
  { key: "cv", label: "CV builder and PDF download", detail: "As many versions as you need", price: 0 },
  { key: "jobs", label: "Job feed", detail: "Find and apply for jobs in Curaçao", price: 0 },
  { key: "messages", label: "Messages with employers", detail: "Chat inside LANSA", price: 0 },
  { key: "learning", label: "Lessons from mentors", detail: "Videos and guides in Resources", price: 0 },
  { key: "certification", label: "Certification exam", detail: "Free for a limited time", price: CERTIFICATION_FEE_NOW, usualPrice: CERTIFICATION_USUAL_FEE },
];

export function talentBill(selected: readonly string[]) {
  const lines = TALENT_ITEMS.filter((item) => selected.includes(item.key));
  return { lines, total: lines.reduce((sum, item) => sum + item.price, 0), complete: lines.length === TALENT_ITEMS.length };
}

/* ── Employers: one plan, cheaper per month the longer the commitment. ── */
export const EMPLOYER_PLANS = [
  { months: 3, monthly: 150 },
  { months: 6, monthly: 125 },
  { months: 12, monthly: 100 },
] as const;
export const EMPLOYER_FROM = Math.min(...EMPLOYER_PLANS.map((p) => p.monthly));

export function employerPlan(months: number | string | null | undefined) {
  const base = EMPLOYER_PLANS[0];
  const plan = EMPLOYER_PLANS.find((p) => p.months === Number(months)) ?? base;
  const total = plan.months * plan.monthly;
  return {
    ...plan,
    total,
    savedAmount: plan.months * base.monthly - total,
    savedPercent: Math.round(((base.monthly - plan.monthly) / base.monthly) * 100),
    /** Share of the highest monthly rate, for the comparison bars. */
    barShare: plan.monthly / base.monthly,
  };
}

/* ── Mentors: the same limit applies to videos and to documents in Resources. ── */
export type MentorTier = "free" | "starter" | "pro";
export const MENTOR_PLANS: Record<MentorTier, { label: string; monthly: number; items: number; link: boolean; featured: boolean }> = {
  free: { label: "Free", monthly: 0, items: 1, link: false, featured: false },
  starter: { label: "Starter", monthly: 30, items: 3, link: true, featured: false },
  pro: { label: "Pro", monthly: 75, items: Infinity, link: true, featured: true },
};
export const MENTOR_TIERS: readonly MentorTier[] = ["free", "starter", "pro"];

/** The cheapest mentor plan that covers what the mentor wants. */
export function mentorPlanFor(want: { items: number; link?: boolean; featured?: boolean }): MentorTier {
  return MENTOR_TIERS.find((tier) => {
    const plan = MENTOR_PLANS[tier];
    return plan.items >= want.items && (!want.link || plan.link) && (!want.featured || plan.featured);
  }) ?? "pro";
}
