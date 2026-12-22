import { Button } from "@/components/ui/button";
import { CVLoadingProgress } from "./CVLoadingProgress";

interface CVProcessingStagesProps {
  fileName: string;
  stage: 'processing' | 'analyzing';
  startTime?: number | null;
  onCancel?: () => void;
}

export function CVProcessingStages({ fileName, onCancel }: CVProcessingStagesProps) {
  return (
    <div>
      <CVLoadingProgress fileName={fileName} />
      {onCancel && <Button variant="ghost" className="cv-import-skip" onClick={onCancel}>Back to file selection</Button>}
    </div>
  );
}
