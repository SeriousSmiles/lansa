import { LoadingSpinner } from "@/components/loading/LoadingSpinner";

interface LansaLoaderProps {
  /** Kept for existing callers; the confetti loader loops until the screen is ready. */
  duration?: number;
  onComplete?: () => void;
}

/** Full-screen wait state: the shared confetti loader, so every environment waits the same way. */
export function LansaLoader(_props: LansaLoaderProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background">
      <LoadingSpinner />
    </div>
  );
}
