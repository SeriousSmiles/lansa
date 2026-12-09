import { cn } from "@/lib/utils";

const PIECES = [
  { shape: "sq", tone: "coral" },
  { shape: "dot", tone: "blue" },
  { shape: "sq", tone: "mango" },
  { shape: "dot", tone: "lagoon" },
] as const;

/**
 * LANSA's loading mark: the brand confetti hopping in a wave, stretching as
 * each piece takes off and squashing as it lands (.lx-loader in index.css).
 * Same 64px footprint as the ring it replaced, so every loading state uses it.
 */
export const LoadingSpinner = ({ className }: { className?: string }) => {
  return (
    <div className={cn("lx-loader", className)} role="status" aria-label="Loading">
      {PIECES.map((p, i) => (
        <span key={i} className="lx-loader-lane" style={{ animationDelay: `${i * 0.14}s` }}>
          <i className="lx-confetti lx-loader-piece" data-shape={p.shape} data-tone={p.tone} style={{ animationDelay: `${i * 0.14}s` }} />
          <i className="lx-loader-shadow" style={{ animationDelay: `${i * 0.14}s` }} />
        </span>
      ))}
    </div>
  );
};
