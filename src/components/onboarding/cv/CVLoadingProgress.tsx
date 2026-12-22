import { LoadingSpinner } from "@/components/loading/LoadingSpinner";

interface CVLoadingProgressProps {
  fileName: string;
  onComplete?: () => void;
}

/** Completion belongs to the upload request, never to a presentation timer. */
export function CVLoadingProgress({ fileName }: CVLoadingProgressProps) {
  return (
    <div className="cv-import-progress">
      <div className="cv-import-loader"><LoadingSpinner /></div>
      <div className="cv-import-file">
        <span className="cv-import-eyebrow">YOUR DOCUMENT</span>
        <p title={fileName}>{fileName}</p>
      </div>
      <div className="cv-import-meter" role="progressbar" aria-label="CV analysis in progress" aria-valuetext="Processing your document">
        <span />
      </div>
      <div className="cv-import-status"><span>Analysis in progress</span><span>Keep this window open</span></div>
      <div className="cv-import-explainer">
        <h3>From your CV to your profile</h3>
        <p>We read your document, identify your experience, education and skills, then prepare suggestions for your profile.</p>
        <div className="cv-import-review-note">You’re in control. Review the results and choose what to add before anything changes on your profile.</div>
      </div>
      <p className="cv-import-wait">Longer documents can take a little more time. Your results will appear here when they’re ready.</p>
    </div>
  );
}

export function CVImportSteps({ step }: { step: "upload" | "parsing" | "results" | "error" }) {
  const current = step === "results" ? 2 : step === "parsing" ? 1 : 0;
  return (
    <ol className="cv-import-steps" aria-label="CV import steps">
      {["Choose CV", "Analyze", "Review"].map((label, index) => (
        <li key={label} className={index <= current ? "is-active" : ""} aria-current={index === current ? "step" : undefined}>
          <span className="cv-import-step-track" aria-hidden="true" />
          <span><b>{String(index + 1).padStart(2, "0")}</b>{label}</span>
        </li>
      ))}
    </ol>
  );
}
