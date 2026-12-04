import { ReactNode } from 'react';
import lansaIcon from '@/assets/lansa-icon.svg';
import uocKonekta from '@/assets/events/uoc-konekta-hosts.webp.asset.json';
import campusEvening from '@/assets/events/lets-link-campus-evening.jpg.asset.json';
import { visualSrc } from '@/lib/events/eventVisuals';
import { brandTokens, showHostLine } from '@/lib/events/eventModel';

/** Bundled, unchanged host lockups an event can opt into (event_campaigns.host_mark). */
const HOST_MARKS: Record<string, { src: string; alt: string }> = {
  uoc_konekta: { src: uocKonekta.url, alt: 'University of Curaçao and Konektá' },
};

/** Event-scoped frame: the visual, host and title stay put; only the card content changes. */
export function EventShell(p: { title: string; host?: string | null; welcome?: string | null; visual?: string; accent?: string; cover?: string | null; brand?: string | null; mark?: string | null; facts?: ReactNode; children: ReactNode; compact?: boolean; bare?: boolean; after?: ReactNode; jump?: ReactNode; className?: string }) {
  const src = p.cover || visualSrc(p.visual || 'willemstad');
  const brand = brandTokens(p.brand);
  const mark = p.mark ? HOST_MARKS[p.mark] : null;
  const style = brand ? ({ '--ev-accent': brand.accent, '--ev-on-accent': brand.onAccent } as React.CSSProperties) : undefined;
  const powered = <footer className="ev-powered"><img src={lansaIcon} alt="" />Powered by Lansa</footer>;

  if (mark) return (
    <div className={`ev-root ev-marked ev-accent-${p.accent || 'orange'}${brand ? ' has-brand' : ''}${p.bare ? ' ev-bare' : ''} ${p.className || ''}`} style={style}>
      <section className={`ll-stage${p.compact ? ' is-compact' : ''}${p.bare ? ' is-bare' : ''}`}>
        {!p.bare && <div className="ll-plate"><img src={mark.src} alt={mark.alt} width={484} height={195} /></div>}
        <div className="ll-photo" aria-hidden="true"><img src={p.cover || campusEvening.url} alt="" /></div>
        <div className="ll-spacer" />
        {p.bare ? <h1 className="sr-only">{p.title}</h1> : (
          <header className="ll-head">
            <p className="ll-eyebrow">{mark.alt.replace(' and ', ' × ')} present</p>
            <h1 className="ll-title">{p.title}</h1>
            {p.facts}
            {p.welcome && !p.compact && <p className="ll-welcome">{p.welcome}</p>}
            {p.jump}
          </header>
        )}
      </section>
      <main className="ev-panel">{p.children}{p.after}</main>
      {powered}
    </div>
  );

  return (
    <div className={`ev-root ev-accent-${p.accent || 'orange'}${brand ? ' has-brand' : ''}${p.bare ? ' ev-bare' : ''} ${p.className || ''}`} style={style}>
      <div className="ev-visual" aria-hidden="true">{src && <img src={src} alt="" />}</div>
      {p.bare ? <h1 className="sr-only">{p.title}</h1> : (
        <header className={`ev-head${p.compact ? ' is-compact' : ''}`}>
          {showHostLine(p.host, p.title) && <p className="ev-host">{p.host} presents</p>}
          <h1 className="ev-title">{p.title}</h1>
          {p.facts}
          {p.welcome && !p.compact && <p className="ev-welcome">{p.welcome}</p>}
          {p.jump}
        </header>
      )}
      <main className="ev-panel">{p.children}{p.after}</main>
      {powered}
    </div>
  );
}
