import { Button } from "@/components/ui/button";
import CertificateDownloadButton from "@/components/certification/CertificateDownloadButton";
import { CertSeals } from "@/components/common/CertSeals";
import type { CertSector } from "@/components/common/certSealModel";
import type { CertResult, Certification } from "@/types/certification";

export interface SectorFeatureCardProps {
  id: string;
  name: string;
  description: string;
  passed: boolean;
  lastScore: number | null;
  result: CertResult | null;
  certification: Certification | null;
  userId: string;
  onStart: () => void;
  src?: string;
}

export function SectorFeatureCard({ id, name, description, passed, lastScore, result, certification, userId, onStart, src }: SectorFeatureCardProps) {
  const [first, ...rest] = name.split(" ");
  return (
    <article className={`sector-card cz-card cz-sector${passed ? " is-earned" : ""}`} data-sector={id}>
      <div className="cz-sector-img">
        {src && <img src={src} alt="" loading="lazy" />}
        <span className="cz-sector-seal"><CertSeals seals={[id as CertSector]} size={46} /></span>
        {passed && <span className="cz-sector-flag">Certified</span>}
      </div>
      <div className="cz-sector-body">
        <div className="flex items-start justify-between gap-4">
          <h3 className="cz-sector-name">{first} <strong>{rest.join(" ")}</strong></h3>
          {lastScore !== null && <p className="cz-sector-score"><span>Score</span>{lastScore.toFixed(0)}%</p>}
        </div>
        <p className="cz-sector-text">{description}</p>
        <div className="mt-auto pt-4 flex flex-wrap gap-3 items-center">
          <Button onClick={onStart} size="lg" variant={passed ? "pill-white" : "primary"} className="flex-1 min-w-[160px]">
            {passed ? "Retake exam" : lastScore !== null ? "Try again · Free" : "Start exam · Free"}
          </Button>
          {passed && result && certification && <CertificateDownloadButton result={result} certification={certification} userId={userId} compact />}
        </div>
      </div>
    </article>
  );
}
