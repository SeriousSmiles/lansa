// Paid mentor plans and their monthly price in XCG. The server decides the
// price and grants the plan; the browser never sets a paid tier itself.
// Keep in step with TIER_CONFIG / pricingModel (parity is tested).
export const MENTOR_PAID_PLANS = { starter: 30, pro: 75 } as const;
export type PaidMentorTier = keyof typeof MENTOR_PAID_PLANS;

const PLAN_DAYS = 30;

export function isPaidMentorTier(tier: unknown): tier is PaidMentorTier {
  return typeof tier === "string" && Object.prototype.hasOwnProperty.call(MENTOR_PAID_PLANS, tier);
}

/** Price in cents for a paid mentor tier, or null when the tier is not sold. */
export function mentorPlanCents(tier: unknown): number | null {
  return isPaidMentorTier(tier) ? MENTOR_PAID_PLANS[tier] * 100 : null;
}

/** A payment may only move a mentor to a more expensive plan than the current one. */
export function isMentorUpgrade(currentTier: unknown, nextTier: unknown): boolean {
  if (!isPaidMentorTier(nextTier)) return false;
  const current = isPaidMentorTier(currentTier) ? MENTOR_PAID_PLANS[currentTier] : 0;
  return MENTOR_PAID_PLANS[nextTier] > current;
}

type Client = { from: (table: string) => any };

/** Moves an existing mentor to the paid plan a completed payment covers. */
export async function grantMentorPlan(supabase: Client, userId: string, tier: unknown): Promise<boolean> {
  if (!isPaidMentorTier(tier)) return false;
  const now = new Date();
  const { data, error } = await supabase
    .from("mentor_subscriptions")
    .update({
      tier,
      price_xcg: MENTOR_PAID_PLANS[tier],
      is_active: true,
      started_at: now.toISOString(),
      expires_at: new Date(now.getTime() + PLAN_DAYS * 86_400_000).toISOString(),
    })
    .eq("user_id", userId)
    .select("id");
  if (error) {
    console.error("Mentor plan grant error:", error);
    return false;
  }
  return Array.isArray(data) && data.length > 0;
}
