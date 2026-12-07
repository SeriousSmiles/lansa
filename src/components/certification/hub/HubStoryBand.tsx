import storyVerified from "@/assets/certification/cert-story-verified.jpg";
import storyVisibility from "@/assets/certification/cert-story-visibility.jpg";
import storyApply from "@/assets/certification/cert-story-apply.jpg";

const CHAPTERS = [
  { title: "Verified, not assumed", body: "A claim on a CV is a guess. A LANSA certification is proof. Sector exams test what employers hire for: accountability, applied thinking and workplace intelligence.", src: storyVerified },
  { title: "Seen where employers look", body: "Certified profiles are the only ones shown in employer Browse and recommended candidate feeds. Pass once and you become discoverable.", src: storyVisibility },
  { title: "Apply with weight behind your name", body: "Once certified you can apply to real jobs from real Curaçao businesses, and your application arrives with your seal attached.", src: storyApply },
];

export function HubStoryBand() {
  return (
    <section id="how-it-works" className="cz-section">
      <p className="cz-eyebrow">Why certify</p>
      <h2 className="cz-h2">Three things change <strong>the moment you pass.</strong></h2>
      <div className="cz-steps">
        {CHAPTERS.map((c, i) => (
          <article key={c.title} className="cz-card cz-step">
            <div className="cz-step-img"><img src={c.src} alt="" loading="lazy" /><span className="cz-step-num">{i + 1}</span></div>
            <div className="cz-step-body">
              <h3>{c.title}</h3>
              <p>{c.body}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
