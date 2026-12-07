import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { CertBadgeBurst } from "../CertBadgeBurst";
import { CertSeals } from "@/components/common/CertSeals";
import { orderSectors } from "@/components/common/certSealModel";

interface HubHeroProps {
  certifiedCount: number;
  totalSectors: number;
  highestScore: number;
  onPrimary: () => void;
  onSecondary: () => void;
  /** The member's own profile, shown in the preview card. */
  profile?: { name?: string | null; title?: string | null; profile_image?: string | null } | null;
  /** Exams the member has passed. */
  earned: string[];
}

export function HubHero({ certifiedCount, totalSectors, highestScore, onPrimary, onSecondary, profile, earned }: HubHeroProps) {
  const seals = orderSectors(earned);
  const name = profile?.name?.trim() || "Your name";
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <section className="cz-hero">
      <div className="min-w-0">
        <p className="cz-eyebrow">LANSA Certification</p>
        <h1 className="cz-display">{seals.length ? <>You're <strong>certified.</strong></> : <>Get <strong>certified.</strong></>}</h1>
        <p className="cz-lead">
          Pass one exam in your sector and a verified seal goes on your profile. It is how Curaçao employers
          see, at a glance, what you actually bring.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Button size="lg" variant="primary" onClick={onPrimary} className="group">
            {seals.length ? "Add another certification" : "Start your certification"}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Button>
          <Button size="lg" variant="pill-white" onClick={onSecondary}>How it works</Button>
        </div>
        <dl className="cz-hero-stats">
          <div><dt>Certified</dt><dd>{certifiedCount}<span>/{totalSectors}</span></dd></div>
          <div><dt>Highest score</dt><dd>{highestScore > 0 ? `${highestScore.toFixed(0)}%` : "–"}</dd></div>
          <div><dt>Price</dt><dd>Free</dd></div>
        </dl>
      </div>

      <div className="cz-hero-stage">
        <div className="cz-pcard">
          <div className="cz-pcard-cover" />
          <div className="cz-pcard-body">
            <div className="cz-pcard-photo-wrap">
              <span className="cz-pcard-photo" aria-hidden="true">
                {profile?.profile_image ? <img src={profile.profile_image} alt="" /> : initials}
              </span>
              <CertBadgeBurst sector={seals[0] ?? "office"} size={150} className="cz-pcard-burst" label={seals.length ? "Your LANSA certification seal" : "Preview of the LANSA certification seal"} />
            </div>
            <p className="cz-pcard-name">{name}</p>
            <p className="cz-pcard-meta">{profile?.title?.trim() || "Your professional title"}</p>
            {seals.length > 1 && <CertSeals seals={seals} size={22} className="mt-3" />}
            <div className="cz-pcard-lines" aria-hidden="true"><span /><span /><span /></div>
          </div>
        </div>
        <p className="cz-hero-note">{seals.length ? "Your seal shows on your photo across LANSA." : "A preview of your profile once you pass."}</p>
      </div>
    </section>
  );
}
