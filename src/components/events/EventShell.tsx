import { ReactNode } from 'react';
import lansaIcon from '@/assets/lansa-icon.svg';
import uocKonekta from '@/assets/events/uoc-konekta-hosts.webp.asset.json';
import { visualSrc } from '@/lib/events/eventVisuals';
import { brandTokens, showHostLine } from '@/lib/events/eventModel';

/** Bundled, unchanged host lockups an event can opt into (event_campaigns.host_mark). */
const HOST_MARKS: Record<string, { src: string; alt: string }> = {
  uoc_konekta: { src: uocKonekta.url, alt: 'University of Curaçao and Konektá' },
};

/** Open-air evening: people as points of light, linked across the campus lawn. */
function LinkGraphic() {
  const nodes: [number, number, number, string][] = [
    [40, 70, 5, 'var(--ll-cyan)'], [120, 40, 3.5, 'var(--ll-white)'], [205, 92, 6, 'var(--ll-yellow)'], [290, 50, 4, 'var(--ll-cyan)'],
    [360, 110, 5, 'var(--ll-white)'], [92, 150, 4, 'var(--ll-blue)'], [250, 170, 4.5, 'var(--ll-cyan)'], [330, 196, 3.5, 'var(--ll-yellow)'],
  ];
  const links = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 2], [2, 6], [6, 4], [6, 7], [4, 7]];
  return (
    <svg className="ll-graphic" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <circle cx="338" cy="44" r="22" fill="var(--ll-yellow)" opacity=".95" />
      <circle cx="350" cy="38" r="20" fill="var(--ll-purple)" />
      {links.map(([a, b]) => <line key={`${a}-${b}`} className="ll-link" x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]} />)}
      {nodes.map(([x, y, r, c], i) => <g key={i}><circle cx={x} cy={y} r={r * 2.6} fill={c} opacity=".16" /><circle className="ll-node" style={{ animationDelay: `${i * 0.35}s` }} cx={x} cy={y} r={r} fill={c} /></g>)}
      <path d="M0 222 C 80 206, 150 214, 210 208 S 340 200, 400 210 L400 240 L0 240Z" fill="var(--ll-black)" opacity=".22" />
    </svg>
  );
}

/** Event-scoped frame: the visual, host and title stay put; only the card content changes. */
export function EventShell(p: { title: string; host?: string | null; welcome?: string | null; visual?: string; accent?: string; cover?: string | null; brand?: string | null; mark?: string | null; facts?: ReactNode; children: ReactNode; compact?: boolean; after?: ReactNode; jump?: ReactNode }) {
  const src = p.cover || visualSrc(p.visual || 'willemstad');
  const brand = brandTokens(p.brand);
  const mark = p.mark ? HOST_MARKS[p.mark] : null;
  const style = brand ? ({ '--ev-accent': brand.accent, '--ev-on-accent': brand.onAccent } as React.CSSProperties) : undefined;
  const powered = <footer className="ev-powered"><img src={lansaIcon} alt="" />Powered by Lansa</footer>;

  if (mark) return (
    <div className={`ev-root ev-marked ev-accent-${p.accent || 'orange'}${brand ? ' has-brand' : ''}`} style={style}>
      <section className={`ll-stage${p.compact ? ' is-compact' : ''}`}>
        <div className="ll-plate"><img src={mark.src} alt={mark.alt} width={484} height={195} /></div>
        <LinkGraphic />
        <header className="ll-head">
          <p className="ll-eyebrow">{mark.alt.replace(' and ', ' × ')} present</p>
          <h1 className="ll-title">{p.title}</h1>
          {p.facts}
          {p.welcome && !p.compact && <p className="ll-welcome">{p.welcome}</p>}
          {p.jump}
        </header>
      </section>
      <main className="ev-panel">{p.children}{p.after}</main>
      {powered}
    </div>
  );

  return (
    <div className={`ev-root ev-accent-${p.accent || 'orange'}${brand ? ' has-brand' : ''}`} style={style}>
      <div className="ev-visual" aria-hidden="true">{src && <img src={src} alt="" />}</div>
      <header className={`ev-head${p.compact ? ' is-compact' : ''}`}>
        {showHostLine(p.host, p.title) && <p className="ev-host">{p.host} presents</p>}
        <h1 className="ev-title">{p.title}</h1>
        {p.facts}
        {p.welcome && !p.compact && <p className="ev-welcome">{p.welcome}</p>}
        {p.jump}
      </header>
      <main className="ev-panel">{p.children}{p.after}</main>
      {powered}
    </div>
  );
}
