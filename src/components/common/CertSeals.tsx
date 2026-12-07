import { sealsLabel, type CertSector } from "./certSealModel";

/** A scalloped seal outline in a 24x24 box: valleys on the inner radius, rounded bumps pulled out to the outer one. */
export function sealPath(n = 12, inner = 9.4, outer = 12.4): string {
  const c = 12;
  const at = (r: number, a: number) => `${(c + r * Math.cos(a)).toFixed(2)} ${(c + r * Math.sin(a)).toFixed(2)}`;
  const step = (Math.PI * 2) / n;
  let d = `M${at(inner, -Math.PI / 2)}`;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + i * step;
    d += ` Q${at(outer, a + step / 2)} ${at(inner, a + step)}`;
  }
  return `${d}Z`;
}
const SEAL_PATH = sealPath();

type Seal = CertSector | "general";

/**
 * Stacked certification seals: one colour per passed exam, each one shifted right so the earlier ones stay visible.
 * Renders nothing when there are no seals, so non-certified people never get one.
 */
export function CertSeals({ seals, size = 16, className = "" }: { seals: readonly Seal[]; size?: number; className?: string }) {
  if (!seals.length) return null;
  const step = Math.round(size * 0.42);
  return (
    <span className={`cert-seals ${className}`} role="img" aria-label={sealsLabel(seals)} title={sealsLabel(seals)}
      style={{ width: size + step * (seals.length - 1), height: size }}>
      {seals.map((s, i) => (
        <svg key={s} className="cert-seal" data-sector={s} viewBox="0 0 24 24" width={size} height={size} style={{ left: i * step }} aria-hidden="true">
          <path className="cert-seal-edge" d={SEAL_PATH} />
          <path d={SEAL_PATH} fill="currentColor" />
          <path className="cert-seal-check" d="M7.6 12.4l3 3 5.8-6.4" />
        </svg>
      ))}
    </span>
  );
}
