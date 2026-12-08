import { supabase } from "@/integrations/supabase/client";
import { orderSectors, sealPasses, type CertSector } from "@/components/common/certSealModel";

/** Passed certification exams per person, read in one batched query. People without a certificate are absent from the map. */
export async function fetchCertSectors(userIds: readonly string[]): Promise<Map<string, CertSector[]>> {
  const ids = [...new Set(userIds.filter(Boolean))];
  const raw = new Map<string, string[]>();
  for (let i = 0; i < ids.length; i += 100) {
    const { data, error } = await supabase.from("cert_certifications").select("user_id, sector").in("user_id", ids.slice(i, i + 100));
    if (error) throw error;
    (data || []).forEach((r) => raw.set(r.user_id, [...(raw.get(r.user_id) || []), r.sector as string]));
  }
  return new Map([...raw].map(([id, sectors]) => [id, orderSectors(sectors)]));
}

/** One person's passed exams with their latest pass date, for the public profile. Readable signed out. */
export async function fetchCertPasses(userId: string) {
  const { data, error } = await supabase.from("cert_certifications").select("sector, date_issued").eq("user_id", userId);
  if (error) throw error;
  return sealPasses(data as { sector: string; date_issued: string | null }[]);
}
