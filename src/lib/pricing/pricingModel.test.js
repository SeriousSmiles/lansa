import { describe, expect, it } from "vitest";
import { TIER_CONFIG } from "@/hooks/useMentorSubscription";
import { MENTOR_PLANS, TALENT_ITEMS, audienceFromParam, employerPlan, mentorPlanFor, talentBill } from "./pricingModel";

describe("pricing rules", () => {
  it("costs people looking for work nothing, with certification free for now (usually XCG 25)", () => {
    const bill = talentBill(TALENT_ITEMS.map((i) => i.key));
    expect(bill.total).toBe(0);
    expect(bill.complete).toBe(true);
    expect(TALENT_ITEMS.find((i) => i.key === "certification").usualPrice).toBe(25);
    expect(talentBill(["cv"]).complete).toBe(false);
  });

  it("charges employers XCG 150, 125 or 100 a month for 3, 6 or 12 months", () => {
    expect(employerPlan(3)).toMatchObject({ monthly: 150, total: 450, savedPercent: 0, savedAmount: 0 });
    expect(employerPlan(6)).toMatchObject({ monthly: 125, total: 750, savedPercent: 17, savedAmount: 150 });
    expect(employerPlan("12")).toMatchObject({ monthly: 100, total: 1200, savedPercent: 33, savedAmount: 600 });
    expect(employerPlan("nonsense").months).toBe(3);
  });

  it("picks the cheapest mentor plan that fits", () => {
    expect(mentorPlanFor({ items: 1 })).toBe("free");
    expect(mentorPlanFor({ items: 3 })).toBe("starter");
    expect(mentorPlanFor({ items: 1, link: true })).toBe("starter");
    expect(mentorPlanFor({ items: Infinity })).toBe("pro");
    expect(mentorPlanFor({ items: 1, featured: true })).toBe("pro");
  });

  it("shows the same mentor plans the mentor dashboard sells", () => {
    for (const tier of ["free", "starter", "pro"]) {
      expect(MENTOR_PLANS[tier]).toMatchObject({ monthly: TIER_CONFIG[tier].price, items: TIER_CONFIG[tier].maxVideos, link: TIER_CONFIG[tier].externalLink, featured: TIER_CONFIG[tier].promoted });
    }
  });

  it("keeps older pricing links working", () => {
    expect(audienceFromParam("biz")).toBe("employer");
    expect(audienceFromParam("pro")).toBe("talent");
    expect(audienceFromParam("mentor")).toBe("mentor");
    expect(audienceFromParam(null)).toBe("talent");
  });
});
