import { useId } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";

export function CVAboutMeReview({ value, found, selected, onChange, onSelectedChange }: {
  value: string; found: boolean; selected: boolean; onChange: (value: string) => void; onSelectedChange: (selected: boolean) => void;
}) {
  const id = useId();
  return (
    <section className="cv-about-review" aria-label="About me from your CV">
      <div className="cv-about-review-head">
        <h3>About me</h3>
        <span>{found ? "Found in your CV" : "Not found in your CV"}</span>
      </div>
      {found ? <>
        <p>Your personal introduction, ready for About me. Review or edit it before applying.</p>
        <Textarea aria-label="Review About me" value={value} onChange={e => onChange(e.target.value)} rows={6} />
        <div className="cv-about-review-select">
          <Checkbox id={id} checked={selected} disabled={!value.trim()} onCheckedChange={checked => onSelectedChange(checked === true)} />
          <label htmlFor={id}>Apply to About me</label>
        </div>
        <p className="cv-about-review-hint">Selected text replaces your current About me. Uncheck to keep what’s already there.</p>
      </> : <p>No personal introduction was detected. We won’t invent one or change your existing About me.</p>}
    </section>
  );
}
