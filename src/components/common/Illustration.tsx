import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import feed from "@/assets/illustrations/feed.webp";
import jobs from "@/assets/illustrations/jobs.webp";
import inbox from "@/assets/illustrations/inbox.webp";
import hiring from "@/assets/illustrations/hiring.webp";
import notifications from "@/assets/illustrations/notifications.webp";
import learning from "@/assets/illustrations/learning.webp";
import lost from "@/assets/illustrations/lost.webp";
import welcome from "@/assets/illustrations/welcome.webp";
import pricingTalent from "@/assets/illustrations/pricing-talent.webp";
import pricingEmployer from "@/assets/illustrations/pricing-employer.webp";
import pricingMentor from "@/assets/illustrations/pricing-mentor.webp";
import pricingCertified from "@/assets/illustrations/pricing-certified.webp";
import pricingTogether from "@/assets/illustrations/pricing-together.webp";
import { ConfettiField } from "@/components/common/BrandConfetti";

/** Painted, people-first LANSA illustrations. One entry per moment. */
import mentorSetup from "@/assets/illustrations/mentor-setup.webp";
import mentorStudio from "@/assets/illustrations/mentor-studio.webp";
export const ILLUSTRATIONS = { feed, jobs, inbox, hiring, notifications, learning, lost, welcome, pricingTalent, pricingEmployer, pricingMentor, pricingCertified, pricingTogether, mentorSetup, mentorStudio } as const;
export type IllustrationName = keyof typeof ILLUSTRATIONS;

export function Illustration({ name, className, size = 168 }: { name: IllustrationName; className?: string; size?: number }) {
  return (
    <img src={ILLUSTRATIONS[name]} alt="" aria-hidden="true" width={size} height={size} loading="lazy" decoding="async"
      className={cn("lx-illustration", className)} style={{ width: size, height: size }} />
  );
}

/** A large painted picture with the live confetti brand pattern around it. Give `alt` when the picture carries meaning. */
export function BrandArt({ name, alt = "", className, confetti = 10, seed = 3, eager = false }: { name: IllustrationName; alt?: string; className?: string; confetti?: number; seed?: number; eager?: boolean }) {
  return (
    <figure className={cn("lx-art", className)}>
      <img src={ILLUSTRATIONS[name]} alt={alt} aria-hidden={alt ? undefined : true} loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} />
      {confetti > 0 && <ConfettiField count={confetti} seed={seed} layout="ring" />}
    </figure>
  );
}

/** Meetup / GetYourGuide style empty state: one warm picture, one sentence, one action. */
export function IllustratedEmpty({ art, title, body, action, className, size }: { art: IllustrationName; title: string; body?: ReactNode; action?: ReactNode; className?: string; size?: number }) {
  return (
    <div className={cn("lx-empty", className)}>
      <Illustration name={art} size={size} />
      <h3>{title}</h3>
      {body && <p>{body}</p>}
      {action && <div className="lx-empty-action">{action}</div>}
    </div>
  );
}
