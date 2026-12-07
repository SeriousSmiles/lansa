/** One seal per passed LANSA certification exam; the order is fixed so stacks always read the same way. */
export const CERT_SECTORS = ["office", "service", "technical", "digital"] as const;
export type CertSector = (typeof CERT_SECTORS)[number];

export const CERT_SECTOR_LABEL: Record<CertSector, string> = {
  office: "Office",
  service: "Service",
  technical: "Technical",
  digital: "Digital",
};

/** Keeps only known exams, one seal each, in the fixed order. Unknown or empty input gives no seals. */
export function orderSectors(sectors?: readonly (string | null | undefined)[] | null): CertSector[] {
  const have = new Set(sectors ?? []);
  return CERT_SECTORS.filter((s) => have.has(s));
}

/** Seals to show for a person: none when not certified; certified people without a recorded exam get one general seal. */
export function sealsFor(certified: boolean | undefined, sectors?: readonly (string | null | undefined)[] | null): (CertSector | "general")[] {
  if (!certified) return [];
  const ordered = orderSectors(sectors);
  return ordered.length ? ordered : ["general"];
}

export function sealsLabel(seals: readonly (CertSector | "general")[]): string {
  const names = seals.filter((s): s is CertSector => s !== "general").map((s) => CERT_SECTOR_LABEL[s]);
  return names.length ? `LANSA certified: ${names.join(", ")}` : "LANSA certified";
}
