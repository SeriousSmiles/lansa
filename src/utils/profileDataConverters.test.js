import { describe, expect, test } from "bun:test";
import { convertJsonToEducationItems, convertJsonToExperienceItems } from "./profileDataConverters";

describe("CV-imported profile rows", () => {
  test("experience keeps the employer and years from the CV", () => {
    const [e] = convertJsonToExperienceItems([{ id: "a", title: "Front Desk Supervisor", company: "Hotel Kura Hulanda", duration: "2019 - present", isCurrentRole: true }]);
    expect(e.title).toBe("Front Desk Supervisor, Hotel Kura Hulanda");
    expect(e.startYear).toBe(2019);
    expect(e.endYear).toBeNull();
  });
  test("education shows degree and school instead of a blank title", () => {
    const [e] = convertJsonToEducationItems([{ id: "b", degree: "BBA Hospitality Management", institution: "University of Curacao", year: "2012 - 2016" }]);
    expect(e.title).toBe("BBA Hospitality Management, University of Curacao");
    expect(e.startYear).toBe(2012);
    expect(e.endYear).toBe(2016);
  });
  test("rows saved by the profile editor are unchanged", () => {
    const [e] = convertJsonToExperienceItems([{ id: "c", title: "Barista, Café", description: "x", startYear: 2020, endYear: 2022 }]);
    expect(e).toEqual({ id: "c", title: "Barista, Café", description: "x", startYear: 2020, endYear: 2022 });
  });
});
