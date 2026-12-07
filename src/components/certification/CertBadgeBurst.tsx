import { useState } from "react";
import { sealPath } from "@/components/common/CertSeals";

const BIG_SEAL = sealPath(16, 9.6, 12.6);
// Confetti: angle (deg), distance (share of half the box), shape and colour. Fixed so the burst always lands the same way.
const PIECES: [number, number, "sq" | "dot", "mango" | "coral" | "lagoon" | "blue"][] = [
  [-100, .78, "sq", "coral"], [-72, .9, "dot", "blue"], [-38, .82, "sq", "mango"], [-12, .7, "dot", "lagoon"],
  [12, .95, "sq", "mango"], [38, .72, "dot", "lagoon"], [62, .86, "sq", "coral"], [88, .92, "dot", "blue"],
  [116, .8, "sq", "mango"], [142, .88, "dot", "lagoon"], [168, .92, "sq", "coral"], [-166, .76, "dot", "blue"],
  [-142, .86, "sq", "mango"], [-122, .64, "dot", "lagoon"],
];

/**
 * The certification moment: the seal pops in, its check draws itself and confetti bursts out and settles around it.
 * Tap or click replays it. With reduced motion the finished badge simply shows.
 */
export function CertBadgeBurst({ sector = "office", size = 150, label = "LANSA certified", className = "" }: { sector?: string; size?: number; label?: string; className?: string }) {
  const [run, setRun] = useState(0);
  const half = size / 2;
  return (
    <span key={run} className={`cz-burst ${className}`} data-sector={sector} role="img" aria-label={label} style={{ width: size, height: size }} onClick={() => setRun((n) => n + 1)}>
      {PIECES.map(([deg, dist, shape, tone], i) => {
        const a = (deg * Math.PI) / 180;
        const s = Math.max(5, Math.round(size * (shape === "sq" ? 0.085 : 0.07) * (i % 3 === 0 ? 1.25 : 1)));
        return <i key={i} className={`cz-confetti cz-confetti-${shape} cz-tone-${tone}`} aria-hidden="true"
          style={{ width: s, height: s, ["--x" as string]: `${(Math.cos(a) * dist * half).toFixed(1)}px`, ["--y" as string]: `${(Math.sin(a) * dist * half).toFixed(1)}px`, ["--r" as string]: `${(i * 37) % 90}deg`, animationDelay: `${0.18 + (i % 5) * 0.03}s, ${1.2 + i * 0.11}s` }} />;
      })}
      <svg className="cz-burst-seal" viewBox="-1 -1 26 26" width={size * 0.6} height={size * 0.6} aria-hidden="true">
        <path d={BIG_SEAL} fill="currentColor" />
        <circle cx="12" cy="12" r="6.6" className="cz-burst-ring" />
        <path className="cz-burst-check" d="M8.6 12.3l2.4 2.4 4.5-5" pathLength={1} />
      </svg>
    </span>
  );
}
