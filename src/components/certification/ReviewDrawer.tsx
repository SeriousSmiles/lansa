import { useState } from "react";
import { Button } from "@/components/ui/button";

interface ReviewDrawerProps {
  answers: Array<{
    cert_questions: {
      scenario: string;
      category: string;
      choices: any[];
      question_type: string;
    };
    selected_option_id: string | null;
    written_answer_text: string | null;
    points_awarded: number;
    reflection: string;
  }>;
  onClose: () => void;
}

export function ReviewDrawer({ answers, onClose }: ReviewDrawerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  
  if (answers.length === 0) return null;
  
  const current = answers[currentIndex];

  const points = current.points_awarded;
  const tone = points >= 8 ? "lagoon" : points >= 5 ? "mango" : "coral";
  const verdict = points >= 8 ? "Excellent" : points >= 5 ? "Good" : "Needs work";
  const answer = current.written_answer_text
    || current.cert_questions.choices?.find((c: any) => c.id === current.selected_option_id)?.text
    || "Not available";

  return (
    <div className="cz cz-review" role="dialog" aria-modal="true" aria-label="Review your answers">
      <div className="cz-review-in">
        <div className="cz-review-top">
          <h2>Question <strong>{currentIndex + 1}</strong> of {answers.length}</h2>
          <Button onClick={onClose} variant="pill-white" size="sm">Close</Button>
        </div>

        <article className="cz-card cz-block">
          <p className="cz-eyebrow" style={{ marginBottom: 0 }}>{current.cert_questions.category.replace(/_/g, " ")}</p>
          <h3 className="cz-review-q">{current.cert_questions.scenario}</h3>

          <div className="cz-quote">
            <span className="cz-label">Your answer</span>
            <p>{answer}</p>
          </div>

          <div className="cz-points" style={{ ["--cz-accent" as string]: `var(--lansa-${tone})` }}>
            <strong><b>{points}</b>/10 points</strong>
            <span>{verdict}</span>
          </div>

          <div className="cz-next" style={{ ["--cz-accent" as string]: "var(--lansa-blue)" }}>
            <span className="cz-label">Reflection</span>
            <p style={{ fontWeight: 500 }}>{current.reflection}</p>
          </div>

          <div className="cz-actions mt-6">
            <Button onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))} disabled={currentIndex === 0} variant="pill-white" size="lg">Previous</Button>
            <Button onClick={() => setCurrentIndex((prev) => Math.min(answers.length - 1, prev + 1))} disabled={currentIndex === answers.length - 1} variant="primary" size="lg">Next</Button>
          </div>
        </article>
      </div>
    </div>
  );
}
