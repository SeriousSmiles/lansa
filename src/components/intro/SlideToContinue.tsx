import { useEffect, useRef, useState } from "react";
import { animate, motion, useTransform, type MotionValue } from "framer-motion";
import { isSlideComplete } from "./welcomeIntroModel";

const KNOB = 46;
const PAD = 5;

/**
 * A pill the person drags from left to right to continue. `progress` (0..1) is shared so the
 * artwork can react while dragging. Keyboard and screen-reader users activate it like a button.
 */
export function SlideToContinue({ label, progress, onComplete }: { label: string; progress: MotionValue<number>; onComplete: () => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [travel, setTravel] = useState(0);
  const done = useRef(false);
  const dragged = useRef(false);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => setTravel(Math.max(0, el.clientWidth - KNOB - PAD * 2));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const x = useTransform(progress, (p) => p * travel);
  const fill = useTransform(progress, (p) => p * travel + KNOB + PAD * 2);
  const labelOpacity = useTransform(progress, [0, 0.55], [1, 0]);
  const knobTurn = useTransform(progress, [0, 1], [0, 360]);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    animate(progress, 1, { duration: 0.18, ease: "easeOut" }).then(onComplete);
  };
  const springBack = () => animate(progress, 0, { type: "spring", stiffness: 420, damping: 26 });
  const nudge = () => { animate(progress, [0, 0.2, 0], { duration: 0.55, ease: "easeInOut" }); };

  return (
    <div ref={track} className="wi-slide" data-testid="intro-slide">
      <motion.span className="wi-slide-fill" style={{ width: fill }} aria-hidden="true" />
      <motion.span className="wi-slide-label" style={{ opacity: labelOpacity }} aria-hidden="true">
        {label}
        <span className="wi-slide-chevrons"><i /><i /><i /></span>
      </motion.span>
      <motion.button
        type="button"
        className="wi-slide-knob"
        aria-label={label}
        data-testid="intro-slide-handle"
        style={{ x }}
        onPanStart={() => { dragged.current = true; }}
        onPan={(_, info) => { if (!done.current && travel > 0) progress.set(Math.min(1, Math.max(0, info.offset.x / travel))); }}
        onPanEnd={(_, info) => { if (isSlideComplete(info.offset.x, travel)) finish(); else if (!done.current) springBack(); }}
        onClick={(e) => {
          // A keyboard or assistive-technology press continues; a plain tap only hints at the gesture.
          if (e.detail === 0) finish();
          else if (!dragged.current) nudge();
          dragged.current = false;
        }}
        onKeyDown={(e) => { if (e.key === "ArrowRight") { e.preventDefault(); finish(); } }}
      >
        <motion.svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ rotate: knobTurn }}>
          <path d="M9 5l7 7-7 7" />
        </motion.svg>
      </motion.button>
    </div>
  );
}
