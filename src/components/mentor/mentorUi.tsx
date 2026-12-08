import type { ReactNode } from "react";
import { LansaIcon, type LansaIconName } from "@/components/common/LansaIcon";
import type { MentorTier } from "@/lib/pricing/pricingModel";
import { approvalCopy, type ApprovalStatus } from "@/lib/mentor/mentorModel";

export type MentorTone = "lagoon" | "mango" | "coral" | "blue";

export function MentorPanel({ title, description, action, children, className = "" }: { title?: string; description?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`mn-panel ${className}`}>
      {(title || action) && (
        <div className="mn-panel-head">
          <div className="min-w-0">{title && <h2>{title}</h2>}{description && <p>{description}</p>}</div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function MentorPill({ tone, children }: { tone?: MentorTone; children: ReactNode }) {
  return <span className={`mn-pill${tone ? ` is-${tone}` : ""}`}>{children}</span>;
}

const TIER_TONE: Record<MentorTier, MentorTone | undefined> = { free: undefined, starter: "blue", pro: "mango" };
const TIER_LABEL: Record<MentorTier, string> = { free: "Free plan", starter: "Starter plan", pro: "Pro plan" };
export function PlanPill({ tier }: { tier: MentorTier }) {
  return <MentorPill tone={TIER_TONE[tier]}>{TIER_LABEL[tier]}</MentorPill>;
}

export function StatusPill({ status }: { status: ApprovalStatus | null | undefined }) {
  const c = approvalCopy(status);
  return <MentorPill tone={c.tone}>{c.pill}</MentorPill>;
}

export function MentorNote({ tone, icon = "timer", title, children, action }: { tone?: "coral" | "lagoon"; icon?: LansaIconName; title?: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className={`mn-note${tone ? ` is-${tone}` : ""}`} role="status">
      <LansaIcon name={icon} size={20} />
      <div className="min-w-0 flex-1">{title && <strong>{title}</strong>}{children}</div>
      {action}
    </div>
  );
}

export function MentorMeter({ share, label }: { share: number; label: string }) {
  return (
    <div className="mn-meter" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)}>
      <span style={{ width: `${Math.round(share * 100)}%` }} />
    </div>
  );
}

export function MentorStat({ tone, label, value, unit, hint, meter, onClick }: { tone: MentorTone; label: string; value: ReactNode; unit?: string; hint?: ReactNode; meter?: number; onClick?: () => void }) {
  const body = (
    <>
      <span className="mn-stat-label">{label}</span>
      <span className="mn-stat-value">{value}{unit && <small> {unit}</small>}</span>
      {meter !== undefined && <MentorMeter share={meter} label={`${label} used`} />}
      {hint && <span className="mn-stat-hint">{hint}</span>}
    </>
  );
  return onClick
    ? <button type="button" className="mn-stat" data-tone={tone} onClick={onClick}>{body}</button>
    : <div className="mn-stat" data-tone={tone}>{body}</div>;
}

export function MentorEmpty({ icon, title, children, action }: { icon: LansaIconName; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mn-empty">
      <span className="mn-empty-icon"><LansaIcon name={icon} size={26} /></span>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function MentorField({ id, label, hint, error, children }: { id: string; label: string; hint?: ReactNode; error?: string | null; children: ReactNode }) {
  return (
    <div className="mn-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? <small id={`${id}-err`} className="is-err" role="alert">{error}</small> : hint ? <small>{hint}</small> : null}
    </div>
  );
}

export function MentorLoading({ rows = 2 }: { rows?: number }) {
  return <div className="grid gap-3" aria-busy="true" aria-label="Loading">{Array.from({ length: rows }).map((_, i) => <div key={i} className="mn-skel" />)}</div>;
}

export function MentorAvatar({ name, image, large }: { name: string; image?: string | null; large?: boolean }) {
  return (
    <span className={`mn-avatar${large ? " is-lg" : ""}`} aria-hidden="true">
      {image ? <img src={image} alt="" onError={(e) => { e.currentTarget.style.display = "none"; }} /> : null}
      {!image && (name.trim().charAt(0).toUpperCase() || "M")}
    </span>
  );
}
