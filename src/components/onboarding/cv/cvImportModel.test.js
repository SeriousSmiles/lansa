import { describe, expect, test } from "bun:test";
import { cvProfileData, cvReviewData, selectedCVData } from "./cvImportModel";
import { normalizeCVExtraction } from "../../../../supabase/functions/parse-cv/extractionModel";

const bio = "I am a multilingual hospitality professional.\n\nI enjoy helping guests feel at home.";
const selections = { personalInfo: false, summary: true, skills: false, experience: false, education: false };
describe("CV About me extraction and review contract", () => {
  for (const key of ["summary", "bio", "aboutMe", "about_me", "personalProfile", "personalStatement", "professionalSummary", "objective", "introduction"]) {
    test(`${key} is carried to About me without rewriting paragraphs`, () => {
      expect(cvReviewData({ personalInfo: { [key]: bio } }).summary).toBe(bio);
    });
  }
  test("legacy flat bio and nested personal information are retained", () => {
    const data = cvReviewData({ personalInfo: { name: "Ana", title: "Host", email: "ana@example.test" }, bio });
    expect(data.summary).toBe(bio);
    expect(data.name).toBe("Ana");
    expect(data.contact?.email).toBe("ana@example.test");
  });
  test("no bio never generates one from experience or skills", () => {
    expect(normalizeCVExtraction({ skills: ["Service"], experience: [{ description: "Welcomed guests" }] }).personalInfo.summary).toBeUndefined();
  });
  test("empty canonical summary falls back to a genuine alternative", () => {
    expect(cvReviewData({ personalInfo: { summary: "  ", bio } }).summary).toBe(bio);
  });
  test("missing-value labels and malformed bios are never imported", () => {
    for (const value of [null, "null", "Not found", "N/A", {}, [], " "]) expect(cvReviewData({ summary: value }).summary).toBeUndefined();
  });
  test("About me can be applied without personal information", () => {
    const data = cvReviewData({ personalInfo: { name: "Ana", summary: bio } });
    const result = selectedCVData(data, selections, bio);
    expect(result).toEqual({ summary: bio });
    expect(cvProfileData(result).personalInfo?.summary).toBe(bio);
    expect(cvProfileData(result).personalInfo?.name).toBeUndefined();
  });
  test("unchecked About me is absent even when personal information is selected", () => {
    const data = cvReviewData({ personalInfo: { name: "Ana", summary: bio } });
    const result = selectedCVData(data, { ...selections, personalInfo: true, summary: false }, bio);
    expect(result.name).toBe("Ana");
    expect(result).not.toHaveProperty("summary");
    expect(cvProfileData(result).personalInfo?.summary).toBeUndefined();
  });
  test("edited summary is used rather than the original text", () => {
    expect(selectedCVData(cvReviewData({ summary: bio }), selections, "My confirmed introduction.").summary).toBe("My confirmed introduction.");
  });
  test("blank edited summary cannot erase an existing About me", () => {
    expect(selectedCVData(cvReviewData({ summary: bio }), selections, "  ")).not.toHaveProperty("summary");
  });
});
