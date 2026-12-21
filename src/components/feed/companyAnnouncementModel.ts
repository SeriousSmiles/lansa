/**
 * Pure rules for the "new on LANSA" company announcement card.
 * The card is a picture drawn in the browser (companyAnnouncementCard) and published as a normal feed post.
 */
import { IMAGE_RATIOS, TITLE_MAX, type ImageRatio, type PostDraft } from "./careerFeedModel";

/** Gradient looks the owner can choose from. `ink` is the text colour, `tile` the logo tile, `bits` the confetti colours. */
export const ANNOUNCE_STYLES = [
  { id: "ocean", label: "Ocean", stops: ["#191f71", "#2b7cee"], glow: ["#1FB5AC", "#5aa2ff"], ink: "#ffffff", bits: ["#FF9F1C", "#F2667A", "#1FB5AC", "#ffffff"] },
  { id: "lagoon", label: "Lagoon", stops: ["#0c5f73", "#1FB5AC"], glow: ["#2b7cee", "#9af0e6"], ink: "#ffffff", bits: ["#FF9F1C", "#F2667A", "#191f71", "#ffffff"] },
  { id: "sunset", label: "Sunset", stops: ["#F2667A", "#FF9F1C"], glow: ["#ffd27a", "#ff8fa0"], ink: "#191f71", bits: ["#191f71", "#2b7cee", "#1FB5AC", "#ffffff"] },
  { id: "tropical", label: "Tropical", stops: ["#1FB5AC", "#2b7cee"], glow: ["#FF9F1C", "#7fd0ff"], ink: "#ffffff", bits: ["#FF9F1C", "#F2667A", "#191f71", "#ffffff"] },
  { id: "night", label: "Night", stops: ["#0b0e3f", "#191f71"], glow: ["#F2667A", "#2b7cee"], ink: "#ffffff", bits: ["#FF9F1C", "#F2667A", "#1FB5AC", "#2b7cee"] },
] as const;
export type AnnounceStyleId = (typeof ANNOUNCE_STYLES)[number]["id"];
export const announceStyle = (id: string) => ANNOUNCE_STYLES.find((s) => s.id === id) ?? ANNOUNCE_STYLES[0];

/** Pixel size of the picture for each feed shape; always the exact shape the feed shows. */
export function announcementSize(ratio: ImageRatio): { width: number; height: number } {
  const r = IMAGE_RATIOS.find((x) => x.id === ratio)?.ratio ?? 1;
  return r > 1 ? { width: Math.round(900 * r), height: 900 } : { width: 1080, height: Math.round(1080 / r) };
}

export interface AnnouncedCompany { name: string; industry?: string | null; city?: string | null; country?: string | null }

const clean = (v?: string | null) => (v || "").trim().replace(/\s+/g, " ");
export const companyPlace = (c: AnnouncedCompany) => [clean(c.city), clean(c.country)].filter(Boolean).join(", ");
/** The small line under the company name on the card. */
export const companyMeta = (c: AnnouncedCompany) => [clean(c.industry), companyPlace(c)].filter(Boolean).join(" · ");

/** The words published with the card. Null when there is no company name to announce. */
export function announcementPost(c: AnnouncedCompany): PostDraft | null {
  const name = clean(c.name);
  if (name.length < 2) return null;
  const place = companyPlace(c);
  return {
    category: "milestone",
    title: `${name} is now on LANSA`.slice(0, TITLE_MAX),
    body: `We’ve just joined LANSA${place ? ` from ${place}` : ""} and look forward to meeting talented people here. Keep an eye out for our vacancies.`,
  };
}

/**
 * Largest size from `sizes` at which `text` fits `maxWidth` in at most `maxLines` lines.
 * At the smallest size the text is cut with an ellipsis rather than overflowing the card.
 */
export function fitLines(text: string, maxWidth: number, maxLines: number, sizes: readonly number[], measure: (size: number, s: string) => number): { size: number; lines: string[] } {
  const words = clean(text).split(" ").filter(Boolean);
  const wrap = (size: number) => {
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (line && measure(size, next) > maxWidth) { lines.push(line); line = w; } else line = next;
    }
    if (line) lines.push(line);
    return lines;
  };
  for (const size of sizes) {
    const lines = wrap(size);
    if (lines.length <= maxLines && lines.every((l) => measure(size, l) <= maxWidth)) return { size, lines };
  }
  const size = sizes[sizes.length - 1];
  const lines = wrap(size).slice(0, maxLines).map((l, i, all) => {
    let s = i === all.length - 1 && wrap(size).length > maxLines ? `${l}…` : l;
    while (s.length > 2 && measure(size, s) > maxWidth) s = `${s.replace(/…$/, "").slice(0, -1).trimEnd()}…`;
    return s;
  });
  return { size, lines };
}
