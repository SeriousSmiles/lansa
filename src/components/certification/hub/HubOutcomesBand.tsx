const STATS = [
  { value: "40", label: "Questions per exam", note: "~40 seconds each" },
  { value: "4", label: "Sectors to choose from", note: "One that fits you" },
  { value: "Free", label: "For a limited time", note: "No payment needed" },
  { value: "∞", label: "Verified for life", note: "Badge stays on your profile" },
];

export function HubOutcomesBand() {
  return (
    <section className="cz-band">
      <p className="cz-eyebrow">What you get</p>
      <h2 className="cz-h2">Earned in an afternoon. <strong>Built to last a career.</strong></h2>
      <div className="cz-stats">
        {STATS.map((s) => (
          <div key={s.label} className="cz-card cz-stat">
            <p className="cz-stat-value">{s.value}</p>
            <p className="cz-stat-label">{s.label}</p>
            <p className="cz-stat-note">{s.note}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
