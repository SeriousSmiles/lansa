import { useEffect, useRef } from "react";
import { IMAGE_RATIOS, type ImageRatio } from "@/components/feed/careerFeedModel";
import { ANNOUNCE_STYLES, type AnnouncedCompany, type AnnounceStyleId } from "@/components/feed/companyAnnouncementModel";
import { cardFontsReady, drawAnnouncement, loadCardLogo } from "@/components/feed/companyAnnouncementCard";

type Props = { company: AnnouncedCompany; logo?: string | null; style: AnnounceStyleId; ratio: ImageRatio; onStyle: (s: AnnounceStyleId) => void; onRatio: (r: ImageRatio) => void; disabled?: boolean };

/** The announcement exactly as it will be published, with its background and shape choices underneath. */
export function AnnounceCard({ company, logo, style, ratio, onStyle, onRatio, disabled }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { name, industry, city, country } = company;
  useEffect(() => {
    let alive = true;
    Promise.all([loadCardLogo(logo), cardFontsReady()]).then(([img]) => {
      if (alive && canvas.current) { drawAnnouncement(canvas.current, { name, industry, city, country, style, ratio, logo: img }); canvas.current.dataset.ready = `${style}-${ratio}`; }
    });
    return () => { alive = false; };
  }, [name, industry, city, country, logo, style, ratio]);
  return (
    <div className="ob-announce">
      <div className="ob-announce-stage">
        <canvas ref={canvas} className="ob-announce-canvas" data-testid="announce-card" role="img" aria-label={`Announcement picture: ${name} is new on LANSA`} />
      </div>
      <div className="ob-announce-styles" role="radiogroup" aria-label="Background">
        {ANNOUNCE_STYLES.map((s) => (
          <button key={s.id} type="button" role="radio" aria-checked={style === s.id} aria-label={s.label} title={s.label} disabled={disabled}
            style={{ ['--a' as string]: s.stops[0], ['--b' as string]: s.stops[1] }} onClick={() => onStyle(s.id)} />
        ))}
      </div>
      <div className="sk-ratios" role="group" aria-label="Shape">
        {IMAGE_RATIOS.map((r) => (
          <button key={r.id} type="button" aria-pressed={ratio === r.id} disabled={disabled} onClick={() => onRatio(r.id)}>
            <span className={`sk-ratio-symbol is-${r.id}`} aria-hidden="true" /><span>{r.label}<small>{r.dimensions}</small></span>
          </button>
        ))}
      </div>
      <p className="ob-announce-why">Opportunity seekers see this on their LANSA feed, so talented people know you’re here.</p>
    </div>
  );
}
