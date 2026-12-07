import { useState } from "react";
import { initials } from "./careerFeedModel";
import { CertSeals } from "@/components/common/CertSeals";
import { orderSectors } from "@/components/common/certSealModel";

/** One avatar rule for people: show their photo when one exists and loads, otherwise their initials. Certified people get their seals at the corner. */
export function FeedAvatar({ name, photo, size = "md", sectors }: { name?: string | null; photo?: string | null; size?: "sm" | "md"; sectors?: readonly string[] | null }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const seals = orderSectors(sectors);
  return <span className="sk-avatar-wrap">
    <span className={`sk-avatar${size === "sm" ? " sk-avatar-sm" : ""}`} aria-hidden="true">
      {photo && failedUrl !== photo ? <img src={photo} alt="" onError={() => setFailedUrl(photo)} /> : initials(name)}
    </span>
    <CertSeals seals={seals} size={size === "sm" ? 13 : 15} className="sk-avatar-seals" />
  </span>;
}
