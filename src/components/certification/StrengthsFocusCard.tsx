interface StrengthsFocusCardProps {
  strengths: string[];
  focusAreas: string[];
}

export function StrengthsFocusCard({ strengths, focusAreas }: StrengthsFocusCardProps) {
  return (
    <section className="cz-card cz-block mb-6">
      <h3 className="cz-block-title">Your professional <strong>profile</strong></h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {strengths.length > 0 && (
          <div>
            <p className="cz-label">Strengths</p>
            <ul className="cz-chips">{strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
          </div>
        )}
        {focusAreas.length > 0 && (
          <div>
            <p className="cz-label">Focus areas</p>
            <ul className="cz-chips is-focus">{focusAreas.map((s, i) => <li key={i}>{s}</li>)}</ul>
          </div>
        )}
      </div>
    </section>
  );
}
