import type { SubscriptionTier } from "@/hooks/useMentorSubscription";
import { PlanPill } from "./mentorUi";

/** Kept for older callers; the plan pill is the one plan label. */
export function TierBadge({ tier }: { tier: SubscriptionTier; className?: string }) {
  return <PlanPill tier={tier} />;
}
