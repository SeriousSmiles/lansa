import { ReactNode } from 'react';
import lansaIcon from '@/assets/lansa-icon.svg';
import { visualSrc } from '@/lib/events/eventVisuals';

/** Event-scoped frame: the photo, host and title stay put; only the card content changes. */
export function EventShell(p: { title: string; host?: string | null; welcome?: string | null; visual?: string; accent?: string; cover?: string | null; facts?: ReactNode; children: ReactNode; compact?: boolean }) {
  const src = p.cover || visualSrc(p.visual || 'willemstad');
  return (
    <div className={`ev-root ev-accent-${p.accent || 'orange'}`}>
      <div className="ev-visual" aria-hidden="true">{src && <img src={src} alt="" />}</div>
      <header className={`ev-head${p.compact ? ' is-compact' : ''}`}>
        {p.host && <p className="ev-host">{p.host} presents</p>}
        <h1 className="ev-title">{p.title}</h1>
        {p.facts}
        {p.welcome && !p.compact && <p className="ev-welcome">{p.welcome}</p>}
      </header>
      <main className="ev-panel">{p.children}</main>
      <footer className="ev-powered"><img src={lansaIcon} alt="" />Powered by Lansa</footer>
    </div>
  );
}
