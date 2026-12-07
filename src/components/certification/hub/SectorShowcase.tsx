import { Briefcase, Users, Wrench, Monitor } from "lucide-react";
import { SectorFeatureCard } from "./SectorFeatureCard";
import type { CertResult, Certification } from "@/types/certification";
import sectorOffice from "@/assets/certification/sector-office.jpg";
import sectorService from "@/assets/certification/sector-service.jpg";
import sectorTechnical from "@/assets/certification/sector-technical.jpg";
import sectorDigital from "@/assets/certification/sector-digital.jpg";

export interface SectorProgress {
  sector: string;
  resultId: string | null;
  lastScore: number | null;
  passed: boolean;
  lastAttempt: string | null;
  fullResult: CertResult | null;
  certification: Certification | null;
}

export const SECTORS = [
  {
    id: "office",
    name: "Office Professional",
    icon: Briefcase,
    description: "Administrative, coordination, and operational work that keeps a business moving.",
    accent: "hsl(215 85% 55%)", // brand blue
    large: true,
    image: sectorOffice,
  },
  {
    id: "service",
    name: "Service Professional",
    icon: Users,
    description: "Customer-facing roles in hospitality, retail, and service where presence is everything.",
    accent: "hsl(14 90% 60%)", // brand orange
    large: true,
    image: sectorService,
  },
  {
    id: "technical",
    name: "Technical Professional",
    icon: Wrench,
    description: "Hands-on, on-site and trade work that businesses rely on day to day.",
    accent: "#191f71", // deep blue
    large: false,
    image: sectorTechnical,
  },
  {
    id: "digital",
    name: "Digital Professional",
    icon: Monitor,
    description: "Tech, marketing, and digital roles building the next generation of Curaçao.",
    accent: "hsl(14 90% 60%)", // orange (warm)
    large: false,
    image: sectorDigital,
  },
] as const;

interface SectorShowcaseProps {
  progress: Record<string, SectorProgress>;
  userId: string;
  onStart: (sectorId: string, sectorName: string) => void;
}

export function SectorShowcase({ progress, userId, onStart }: SectorShowcaseProps) {
  return (
    <section id="sectors" className="cz-section">
      <p className="cz-eyebrow">Choose your sector</p>
      <div className="flex items-end justify-between gap-x-10 gap-y-3 flex-wrap">
        <h2 className="cz-h2">Four exams. <strong>One verified you.</strong></h2>
        <p className="cz-section-note">Each exam is 40 questions, ~40 seconds each, sector-specific. Free for a limited time, verified for life. Every exam has its own seal colour, and they stack on your photo.</p>
      </div>
      <div className="cz-sectors">
        {SECTORS.map((s) => {
          const p = progress[s.id];
          return (
            <SectorFeatureCard key={s.id} id={s.id} name={s.name} description={s.description}
              passed={p?.passed ?? false} lastScore={p?.lastScore ?? null} result={p?.fullResult ?? null}
              certification={p?.certification ?? null} userId={userId} onStart={() => onStart(s.id, s.name)} src={s.image} />
          );
        })}
      </div>
    </section>
  );
}
