import { useMemo } from "react";
import { cn } from "@/lib/utils";

/**
 * LANSA's brand pattern: the certification confetti. Rounded squares and dots in mango, coral, lagoon and blue.
 * Use it around illustrations and branded visuals instead of inventing new decoration.
 */
const TONES = ["coral", "blue", "mango", "lagoon"] as const;

function seeded(seed: number) {
  let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

type Piece = { x: number; y: number; size: number; rot: number; shape: "sq" | "dot"; tone: (typeof TONES)[number]; delay: number };

/** Fixed positions for a seed, so the pattern never jumps between renders. "ring" keeps the middle clear for a picture. */
export function confettiPieces(count: number, seed = 1, layout: "ring" | "scatter" = "scatter"): Piece[] {
  const r = seeded(seed);
  return Array.from({ length: count }, (_, i) => {
    let x = r() * 100, y = r() * 100;
    if (layout === "ring") {
      const angle = ((i + r() * 0.7) / count) * Math.PI * 2;
      const reach = 44 + r() * 8;
      x = 50 + Math.cos(angle) * reach;
      y = 50 + Math.sin(angle) * reach;
    }
    return { x, y, size: 9 + Math.round(r() * 9), rot: Math.round(r() * 90), shape: i % 2 ? "dot" : "sq", tone: TONES[i % TONES.length], delay: +(r() * 3).toFixed(2) };
  });
}

/** The pattern, gently floating, filling its nearest positioned parent. Purely decorative. */
export function ConfettiField({ count = 14, seed = 1, layout = "scatter", className }: { count?: number; seed?: number; layout?: "ring" | "scatter"; className?: string }) {
  const pieces = useMemo(() => confettiPieces(count, seed, layout), [count, seed, layout]);
  return (
    <span className={cn("lx-confetti-field", className)} aria-hidden="true">
      {pieces.map((p, i) => (
        <i key={i} className="lx-confetti" data-shape={p.shape} data-tone={p.tone}
          style={{ left: `${p.x.toFixed(1)}%`, top: `${p.y.toFixed(1)}%`, width: p.size, height: p.size, rotate: `${p.rot}deg`, animationDelay: `-${p.delay}s` }} />
      ))}
    </span>
  );
}

/** A one-off celebration from the centre of its positioned parent. Change `run` to fire it; 0 shows nothing. */
export function ConfettiBurst({ run, count = 16, reach = 120 }: { run: number; count?: number; reach?: number }) {
  const pieces = useMemo(() => confettiPieces(count, 7, "ring"), [count]);
  if (!run) return null;
  return (
    <span key={run} className="lx-confetti-burst" aria-hidden="true">
      {pieces.map((p, i) => {
        const angle = (i / count) * Math.PI * 2;
        const far = reach * (0.6 + (i % 4) * 0.14);
        return <i key={i} className="lx-confetti" data-shape={p.shape} data-tone={p.tone}
          style={{ width: p.size, height: p.size, ["--x" as string]: `${(Math.cos(angle) * far).toFixed(0)}px`, ["--y" as string]: `${(Math.sin(angle) * far).toFixed(0)}px`, ["--r" as string]: `${p.rot + 120}deg`, animationDelay: `${(i % 5) * 0.025}s` }} />;
      })}
    </span>
  );
}
