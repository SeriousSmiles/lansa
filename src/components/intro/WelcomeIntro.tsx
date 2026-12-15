import { useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "framer-motion";
import nightPhoto from "@/assets/intro/lansa-intro-night.webp.asset.json";
import passArt from "@/assets/intro/lansa-intro-pass.webp.asset.json";
import connectArt from "@/assets/intro/lansa-intro-connect.webp.asset.json";
import findWorkPhoto from "@/assets/intro/lansa-intro-find-work.webp.asset.json";
import hireTalentPhoto from "@/assets/intro/lansa-intro-hire-talent.webp.asset.json";
import { SlideToContinue } from "./SlideToContinue";
import seekerCoach from "@/assets/intro/lansa-welcome-seeker-coach.webp.asset.json";
import seekerCert from "@/assets/intro/lansa-welcome-seeker-cert.webp.asset.json";
import seekerJobs from "@/assets/intro/lansa-welcome-seeker-jobs.webp.asset.json";
import employerTalent from "@/assets/intro/lansa-welcome-employer-talent.webp.asset.json";
import employerMatch from "@/assets/intro/lansa-welcome-employer-match.webp.asset.json";
import employerPost from "@/assets/intro/lansa-welcome-employer-post.webp.asset.json";
import mentorShare from "@/assets/intro/lansa-welcome-mentor-share.webp.asset.json";
import mentorStudio from "@/assets/intro/lansa-welcome-mentor-studio.webp.asset.json";
import mentorGrow from "@/assets/intro/lansa-welcome-mentor-grow.webp.asset.json";
import { nextIntroStep, type IntroSlide } from "./welcomeIntroModel";

/** One picture per screen, never shared between screens. */
const OBJECT_ART: Record<string, string> = {
  "seeker-coach": seekerCoach.url, "seeker-cert": seekerCert.url, "seeker-jobs": seekerJobs.url,
  "employer-talent": employerTalent.url, "employer-match": employerMatch.url, "employer-post": employerPost.url,
  "mentor-share": mentorShare.url, "mentor-studio": mentorStudio.url, "mentor-grow": mentorGrow.url,
};

function IntroLogo() {
  return (
    <span className="wi-logo" aria-label="Lansa">
      <svg viewBox="0 0 195 278" aria-hidden="true"><path fill="currentColor" d="M192.24 79.4297C193.315 79.378 194.225 80.1786 194.299 81.2402C198.281 138.256 162.444 200.998 115.64 252.745C114.934 253.525 113.633 252.82 113.889 251.805C117.96 235.652 118.604 221.288 115.821 208.71C93.5583 244.629 41.4624 272.184 3.17969 277.964C0.382 278.386 -1.09487 275.081 0.960938 273.157C53.6288 223.883 72.3362 202.174 90.2139 174.143C63.9967 188.005 42.3342 197.788 22.0967 201.218C19.9215 201.586 18.2139 199.482 18.9463 197.424C51.7491 105.252 130.72 82.3892 192.24 79.4297ZM115.171 0C134.911 0 150.914 16.8916 150.914 37.7285C150.914 58.5656 134.911 75.458 115.171 75.458C95.4306 75.4579 79.4277 58.5655 79.4277 37.7285C79.4279 16.8917 95.4307 0.00010895 115.171 0Z" /></svg>
      <span>Lansa</span>
    </span>
  );
}

/** The floating picture: bobs on its own and leans with the slide gesture. */
function IntroArt({ slide, progress }: { slide: IntroSlide; progress: MotionValue<number> }) {
  const lean = useTransform(progress, [0, 1], [0, 9]);
  const drift = useTransform(progress, [0, 1], [0, 26]);
  const grow = useTransform(progress, [0, 1], [1, 1.06]);

  if (slide.art === "photos") {
    return (
      <motion.div className="wi-art wi-art-photos" style={{ x: drift, scale: grow }} aria-hidden="true">
        <span className="wi-ring" /><span className="wi-ring wi-ring-2" />
        <figure className="wi-photo wi-photo-a"><img src={findWorkPhoto.url} alt="" draggable={false} /><figcaption>Find work</figcaption></figure>
        <figure className="wi-photo wi-photo-b"><img src={hireTalentPhoto.url} alt="" draggable={false} /><figcaption>Hire talent</figcaption></figure>
      </motion.div>
    );
  }
  const src = slide.art === "pass" ? passArt.url : slide.art === "connect" ? connectArt.url : OBJECT_ART[slide.image || ""];
  return (
    <motion.div className={`wi-art wi-art-${slide.art}`} style={{ x: drift, rotate: lean, scale: grow }} aria-hidden="true">
      {slide.art !== "pass" && <><span className="wi-ring" /><span className="wi-ring wi-ring-2" /></>}
      <span className="wi-float">
        <img src={src} alt="" draggable={false} />
      </span>
      <span className="wi-float-shadow" />
    </motion.div>
  );
}

export default function WelcomeIntro({ slides, onDone }: { slides: IntroSlide[]; onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const progress = useMotionValue(0);
  const calm = useReducedMotion();
  const slide = slides[index];
  const last = index === slides.length - 1;

  useEffect(() => { progress.set(0); }, [index, progress]);

  const advance = () => {
    const next = nextIntroStep(index, slides.length);
    if (next === "done") onDone(); else setIndex(next);
  };

  const enter = calm ? { opacity: 0 } : { opacity: 0, x: 44 };
  const leave = calm ? { opacity: 0 } : { opacity: 0, x: -44 };

  return (
    <main className="wi" data-tone={slide.tone} data-testid="welcome-intro">
      <div className="wi-bg" aria-hidden="true">
        {slides.some((s) => s.tone === "night") && <img className="wi-bg-photo" src={nightPhoto.url} alt="" decoding="async" />}
      </div>

      <div className="wi-frame">
        <header className="wi-top">
          <IntroLogo />
        </header>

        <AnimatePresence mode="wait" initial={false}>
          <motion.section key={slide.id} className="wi-stage" initial={enter} animate={{ opacity: 1, x: 0 }} exit={leave}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }} aria-live="polite">
            <IntroArt slide={slide} progress={progress} />
            <div className="wi-copy">
              <h1 className="wi-title">{slide.titleTop}<br /><span>{slide.titleAccent}</span></h1>
              <p className="wi-body">{slide.body}</p>
            </div>
          </motion.section>
        </AnimatePresence>

        <footer className="wi-foot">
          <div className="wi-dots" role="group" aria-label={`Screen ${index + 1} of ${slides.length}`}>
            {slides.map((s, i) => (
              <button key={s.id} type="button" aria-label={`Go to screen ${i + 1}`} aria-current={i === index ? "step" : undefined} onClick={() => setIndex(i)} />
            ))}
          </div>
          <SlideToContinue key={slide.id} label={slide.slideLabel} progress={progress} onComplete={advance} />
          {last
            ? <button type="button" className="wi-skip" onClick={() => setIndex(0)}>Replay intro</button>
            : <button type="button" className="wi-skip" onClick={onDone}>Skip intro</button>}
        </footer>
      </div>
    </main>
  );
}
