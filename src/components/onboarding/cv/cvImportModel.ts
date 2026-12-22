import type { CVExtractedData } from "@/services/cvDataService";
import { cvText, normalizeCVExtraction } from "../../../../supabase/functions/parse-cv/extractionModel";

export interface CVReviewData {
  name?: string; title?: string; summary?: string;
  contact?: { email?: string; phone?: string; location?: string };
  skills: string[];
  experience: Array<{ title: string; company: string; duration: string; description: string }>;
  education: Array<{ degree: string; institution: string; year: string }>;
}
export function cvReviewData(value: unknown): CVReviewData {
  const data = normalizeCVExtraction(value);
  return { name: data.personalInfo.name, title: data.personalInfo.title, summary: data.personalInfo.summary,
    contact: { email: data.personalInfo.email, phone: data.personalInfo.phone, location: data.personalInfo.location },
    skills: data.skills, experience: data.experience, education: data.education };
}
export interface CVSectionSelection { personalInfo: boolean; summary: boolean; skills: boolean; experience: boolean; education: boolean; }
export function selectedCVData(data: CVReviewData, selections: CVSectionSelection, summary: string) {
  const selected: Partial<CVReviewData> = {};
  if (selections.personalInfo) { selected.name = data.name; selected.title = data.title; selected.contact = data.contact; }
  if (selections.summary && cvText(summary)) selected.summary = cvText(summary);
  if (selections.skills) selected.skills = data.skills;
  if (selections.experience) selected.experience = data.experience;
  if (selections.education) selected.education = data.education;
  return selected;
}
export function cvProfileData(data: Partial<CVReviewData>): Partial<CVExtractedData> {
  const result: Partial<CVExtractedData> = {};
  if (data.name || data.title || data.summary || data.contact) result.personalInfo = { name: data.name, title: data.title, summary: data.summary, ...data.contact };
  if (data.skills) result.skills = data.skills;
  if (data.experience) result.experience = data.experience;
  if (data.education) result.education = data.education;
  return result;
}
