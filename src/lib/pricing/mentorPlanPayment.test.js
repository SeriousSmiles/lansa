import { describe, expect, it } from "vitest";
import { MENTOR_PLANS } from "./pricingModel";
import { MENTOR_PAID_PLANS, isMentorUpgrade, mentorPlanCents } from "../../../supabase/functions/_shared/mentorPlans";

describe("mentor plan payments", () => {
  it("charges the same price the plan screen shows", () => {
    expect(MENTOR_PAID_PLANS).toEqual({ starter: MENTOR_PLANS.starter.monthly, pro: MENTOR_PLANS.pro.monthly });
    expect(mentorPlanCents("starter")).toBe(3000);
    expect(mentorPlanCents("pro")).toBe(7500);
  });

  it("never sells Free or an unknown plan", () => {
    expect(mentorPlanCents("free")).toBeNull();
    expect(mentorPlanCents("gold")).toBeNull();
    expect(mentorPlanCents(undefined)).toBeNull();
  });

  it("only moves a mentor to a higher plan", () => {
    expect(isMentorUpgrade("free", "starter")).toBe(true);
    expect(isMentorUpgrade("free", "pro")).toBe(true);
    expect(isMentorUpgrade("starter", "pro")).toBe(true);
    expect(isMentorUpgrade("starter", "starter")).toBe(false);
    expect(isMentorUpgrade("pro", "starter")).toBe(false);
    expect(isMentorUpgrade("starter", "free")).toBe(false);
  });
});
