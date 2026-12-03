import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import lansaIcon from '@/assets/lansa-icon.svg';

/** Lightweight page frame usable before standard onboarding is finished (event guests). */
export function LightPage({ title, eyebrow, back, children, actions }: { title: string; eyebrow?: string; back?: { to: string; label: string }; children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="cx-page">
      <header className="cx-head">
        <div className="cx-head-in">
          {back && <Link to={back.to} className="cx-back"><ArrowLeft className="h-4 w-4" /> {back.label}</Link>}
          <div className="cx-head-row">
            <div className="min-w-0">{eyebrow && <p className="cx-eyebrow">{eyebrow}</p>}<h1 className="cx-title">{title}</h1></div>
            {actions}
          </div>
        </div>
      </header>
      <main className="cx-main">{children}</main>
      <footer className="ev-powered cx-powered"><img src={lansaIcon} alt="" />Lansa</footer>
    </div>
  );
}
