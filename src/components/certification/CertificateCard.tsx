import type { ReactNode } from "react";
import lansaMark from "@/assets/lansa-icon.svg";
import { CertBadgeBurst } from "./CertBadgeBurst";
import { certCategoryBars, certIsHighPerformer, certIssuedOn, certLevelLabel, certScore, certSector } from "@/lib/certification/certificateModel";

export interface CertificateCardProps {
  name: string;
  sector: string;
  level: string;
  totalScore: number;
  categoryScores: Record<string, number>;
  dateIssued: string;
  code: string;
  /** Buttons shown under the certificate, such as Download. */
  children?: ReactNode;
}

/** The certificate as it looks on screen; the PDF (CertificateDoc) mirrors this layout, so change them together. */
export function CertificateCard({ name, sector, level, totalScore, categoryScores, dateIssued, code, children }: CertificateCardProps) {
  const sec = certSector(sector);
  const bars = certCategoryBars(categoryScores);
  return (
    <article className="cz-card cz-cert" data-sector={sector} aria-label={`${sec.name} certificate for ${name}`}>
      <div className="cz-cert-main">
        <p className="cz-cert-brand"><img src={lansaMark} alt="" />LANSA</p>
        <div>
          <p className="cz-eyebrow">{sec.name} Professional Certification</p>
          <p className="cz-cert-pre">This certifies that</p>
          <h2 className="cz-cert-name">{name}</h2>
          <p className="cz-cert-line">is <strong>LANSA certified</strong> for <strong className="cz-cert-accent">{sec.name.toLowerCase()}</strong> work.</p>
        </div>
        {bars.length > 0 && (
          <div>
            <p className="cz-label">Results by skill area</p>
            <div className="cz-bars">
              {bars.map((b) => (
                <div key={b.key}>
                  <p className="cz-bar-head"><span>{b.label}</span><strong>{b.score}%</strong></p>
                  <div className="cz-track" role="img" aria-label={`${b.label} ${b.score}%`}><i style={{ width: `${b.score}%` }} /></div>
                </div>
              ))}
            </div>
          </div>
        )}
        <dl className="cz-facts">
          <div><dt className="cz-label">Issued</dt><dd>{certIssuedOn(dateIssued)}</dd></div>
          <div><dt className="cz-label">Certificate number</dt><dd>{code}</dd></div>
          <div><dt className="cz-label">Issued by</dt><dd>LANSA, Curaçao</dd></div>
        </dl>
      </div>
      <aside className="cz-cert-side">
        <CertBadgeBurst sector={sector} size={200} label={`${sec.name} certification seal`} />
        <p className="cz-label">Total score</p>
        <p className="cz-cert-score">{certScore(totalScore)}%</p>
        <p className={`cz-level${certIsHighPerformer(level) ? " is-high" : ""}`}>{certLevelLabel(level)}</p>
      </aside>
      {children && <div className="cz-cert-actions">{children}</div>}
    </article>
  );
}
