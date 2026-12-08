import { CERT_CATEGORIES, certScore } from "@/lib/certification/certificateModel";

interface CategoryCardProps {
  category: string;
  score: number;
  summary: string;
  nextStep: string;
}

const LABELS = Object.fromEntries(CERT_CATEGORIES);

export function CategoryCard({ category, score, summary, nextStep }: CategoryCardProps) {
  const value = certScore(score);
  const tone = value >= 80 ? "strong" : value >= 70 ? "steady" : "grow";
  const label = LABELS[category] || String(category || "").replace(/_/g, " ");
  return (
    <article className="cz-card cz-skill" data-tone={tone}>
      <div className="cz-skill-head">
        <h3>{label}</h3>
        <p>{value}%</p>
      </div>
      <div className="cz-track" role="img" aria-label={`${label} ${value}%`}><i style={{ width: `${value}%` }} /></div>
      {summary && <p className="cz-skill-text">{summary}</p>}
      {nextStep && (
        <div className="cz-next">
          <span className="cz-label">Next step</span>
          <p>{nextStep}</p>
        </div>
      )}
    </article>
  );
}
