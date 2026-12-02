import { ExperienceItem, EducationItem, LanguageItem } from "@/hooks/profile/profileTypes";
import { v4 as uuidv4 } from "@/utils/uuid";
import { Json } from "@/integrations/supabase/types";

const yearIn = (v: unknown): number | undefined => {
  const m = typeof v === "number" ? String(v) : typeof v === "string" ? v.match(/(19|20)\d{2}/)?.[0] : undefined;
  return m ? parseInt(m, 10) : undefined;
};
const yearsFromRange = (range: unknown): { start?: number; end?: number | null } => {
  if (typeof range !== "string") return {};
  const found = range.match(/(19|20)\d{2}/g) || [];
  const current = /present|current|now|heden|actual/i.test(range);
  return { start: found[0] ? parseInt(found[0], 10) : undefined, end: current ? null : found[1] ? parseInt(found[1], 10) : undefined };
};
const joinParts = (...parts: unknown[]) => parts.filter((x) => typeof x === "string" && x.trim()).map((x) => (x as string).trim()).join(", ");

/**
 * Convert JSON from database to typed experience objects.
 * Also reads CV-import rows, which store company/duration instead of startYear/endYear.
 */
export const convertJsonToExperienceItems = (jsonData: any): ExperienceItem[] => {
  if (!jsonData || !Array.isArray(jsonData)) return [];

  return jsonData.map((item: any) => {
    const range = yearsFromRange(item.duration);
    const title = item.company && item.title && !String(item.title).includes(item.company) ? joinParts(item.title, item.company) : (item.title || item.company || "");
    const end = item.endYear !== undefined ? item.endYear : item.isCurrentRole ? null : range.end ?? yearIn(item.endDate);
    return {
      id: item.id || uuidv4(),
      title,
      description: item.description || "",
      startYear: item.startYear || range.start || yearIn(item.startDate),
      endYear: end === null ? null : end || undefined
    };
  });
};

/**
 * Convert typed experience objects to JSON format for database storage
 */
export const convertExperienceItemsToJson = (items: ExperienceItem[]): Json => {
  if (!items || !Array.isArray(items)) return [];
  
  return items.map(item => ({
    id: item.id || uuidv4(),
    title: item.title || "",
    description: item.description || "",
    startYear: item.startYear || null,
    endYear: item.endYear === undefined ? null : item.endYear
  }));
};

/**
 * Convert JSON from database to typed education objects.
 * Also reads CV-import rows, which store degree/institution/year instead of title.
 */
export const convertJsonToEducationItems = (jsonData: any): EducationItem[] => {
  if (!jsonData || !Array.isArray(jsonData)) return [];

  return jsonData.map((item: any) => {
    const range = yearsFromRange(item.year);
    const end = item.endYear !== undefined ? item.endYear : range.end ?? (range.start ? undefined : yearIn(item.graduationYear));
    return {
      id: item.id || uuidv4(),
      title: item.title || joinParts(item.degree, item.institution),
      description: item.description || "",
      startYear: item.startYear || range.start,
      endYear: end === null ? null : end || undefined
    };
  });
};

/**
 * Convert typed education objects to JSON format for database storage
 */
export const convertEducationItemsToJson = (items: EducationItem[]): Json => {
  if (!items || !Array.isArray(items)) return [];
  
  return items.map(item => ({
    id: item.id || uuidv4(),
    title: item.title || "",
    description: item.description || "",
    startYear: item.startYear || null,
    endYear: item.endYear === undefined ? null : item.endYear
  }));
};

/**
 * Convert string array to proper skills format
 */
export const convertToSkillsArray = (skills: string[] | null | undefined): string[] => {
  if (!skills) return [];
  if (!Array.isArray(skills)) return [];
  
  return skills.filter(Boolean);
};

/**
 * Safely parse JSON string or return default value
 */
export const safelyParseJson = <T>(jsonString: string | null | undefined, defaultValue: T): T => {
  if (!jsonString) return defaultValue;
  
  try {
    return JSON.parse(jsonString) as T;
  } catch (error) {
    console.error("Error parsing JSON:", error);
    return defaultValue;
  }
};

/**
 * Convert any database value to a string with default
 */
export const convertToString = (value: any, defaultValue: string = ""): string => {
  if (value === null || value === undefined) return defaultValue;
  return String(value);
};

/**
 * Convert any database value to a number with default
 */
export const convertToNumber = (value: any, defaultValue: number = 0): number => {
  if (value === null || value === undefined) return defaultValue;
  
  const parsed = Number(value);
  return isNaN(parsed) ? defaultValue : parsed;
};

/**
 * Convert JSON from database to typed language objects
 */
export const convertJsonToLanguageItems = (jsonData: any): LanguageItem[] => {
  if (!jsonData || !Array.isArray(jsonData)) return [];
  
  return jsonData.map((item: any) => ({
    id: item.id || uuidv4(),
    name: item.name || "",
    level: item.level && item.level >= 1 && item.level <= 5 ? item.level : 3
  }));
};

/**
 * Convert typed language objects to JSON format for database storage
 */
export const convertLanguageItemsToJson = (items: LanguageItem[]): Json => {
  if (!items || !Array.isArray(items)) return [];
  
  return items.map(item => ({
    id: item.id || uuidv4(),
    name: item.name || "",
    level: item.level || 3
  }));
};

/**
 * Ensure a value is a valid color code
 */
export const ensureValidColor = (color: string | null | undefined, defaultColor: string = "#FF6B4A"): string => {
  if (!color) return defaultColor;
  
  // Simple check if it looks like a valid hex color
  const hexColorRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
  return hexColorRegex.test(color) ? color : defaultColor;
};
