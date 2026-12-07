import type { ReactNode } from "react";

/** One header rule for every desktop employer screen: eyebrow, big title, supporting line, actions on the right. */
export function EmployerPageHeader({ eyebrow, title, subtitle, actions }: { eyebrow?: ReactNode; title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="ew-head">
      <div className="min-w-0">
        {eyebrow && <p className="ew-eyebrow">{eyebrow}</p>}
        <h1 className="ew-title">{title}</h1>
        {subtitle && <p className="ew-sub">{subtitle}</p>}
      </div>
      {actions && <div className="ew-head-actions">{actions}</div>}
    </header>
  );
}
