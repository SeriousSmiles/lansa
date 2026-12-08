import { ConfettiField } from "@/components/common/BrandConfetti";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReducedMotion, useScroll, useSpring, useTransform, useMotionValueEvent, type MotionValue } from "framer-motion";
import { ArrowRight, BadgeCheck, Check, Clock, Heart, MessageCircle, Search, Sparkles, X, Briefcase, Users, TrendingUp } from "lucide-react";
import p1 from "@/assets/landing/people/p1-couch-phone.jpg";
import gabrielaPortrait from "@/assets/landing/people/gabriela-cafe.webp.asset.json";
import p4 from "@/assets/landing/people/p4-videocall.jpg";
import p7 from "@/assets/landing/people/p7-blazer-laptop.jpg";
import handPhone from "@/assets/landing/action/hand-phone-discover.webp";
import workPhoto from "@/assets/landing/action/desk-resume.webp";
import examPhoto from "@/assets/landing/action/certificate.webp";
import discoverPhoto from "@/assets/landing/action/phone-cafe.webp";
import hirePhoto from "@/assets/landing/action/interview-table.webp";

/* Illustrative product UI, fictional sample content, for marketing only. */
function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-3xl border border-border bg-card p-5 text-dashboard-ink shadow-2xl ${className}`}>{children}</div>;
}

function useIsDesktop() {
  const q = "(min-width: 1024px)";
  const [m, setM] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => { const mq = window.matchMedia(q); const h = () => setM(mq.matches); mq.addEventListener("change", h); return () => mq.removeEventListener("change", h); }, []);
  return m;
}

/* ---------- 1. Giant word-by-word manifesto over real photos ---------- */
const MANIFESTO = "Bo ta bon. You have the skills, the story and the drive. Lansa makes sure the right people finally see it.";

function Word({ word, progress, range }: { word: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.28, 1]);
  const y = useTransform(progress, range, [18, 0]);
  const accent = /^(bon\.|see|it\.)$/i.test(word);
  return <motion.span style={{ opacity, y }} className={`mr-[0.22em] inline-block ${accent ? "text-primary" : ""}`}>{word}</motion.span>;
}

export function ManifestoScroll() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const isDesktop = useIsDesktop();
  const { scrollYProgress } = useScroll({ target: ref, offset: isDesktop ? ["start start", "end end"] : ["start 0.9", "start 0.15"] });
  const words = MANIFESTO.split(" ");
  const phoneY = useTransform(scrollYProgress, [0, 1], ["8%", "-8%"]);
  const phoneR = useTransform(scrollYProgress, [0, 1], [-4, 3]);
  const notif = useTransform(scrollYProgress, [0.55, 0.75], [0, 1]);
  const notifY = useTransform(scrollYProgress, [0.55, 0.75], [30, 0]);
  const Phone = (
    <div className="relative mx-auto w-full max-w-[380px]">
      <motion.img src={handPhone} alt="A hand holding a phone showing the Lansa Discover screen" style={reduce || !isDesktop ? undefined : { y: phoneY, rotate: phoneR }}
        className="aspect-[4/5] w-full lg:aspect-[2/3] rounded-[2.5rem] object-cover shadow-2xl ring-1 ring-dashboard-on-ink/10" />
      <motion.div style={reduce || !isDesktop ? undefined : { opacity: notif, y: notifY }}
        initial={!isDesktop && !reduce ? { opacity: 0, y: 20 } : undefined} whileInView={!isDesktop && !reduce ? { opacity: 1, y: 0 } : undefined} viewport={{ once: true, amount: 0.6 }}
        className="absolute inset-x-3 bottom-3 lg:inset-x-auto lg:-left-16 lg:bottom-10">
        <Panel className="flex w-full lg:w-64 items-center gap-3 p-3 sm:p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"><Heart className="h-5 w-5" /></span>
          <div className="min-w-0"><p className="font-urbanist text-sm font-extrabold">Caribe Logistics is interested</p><p className="text-xs text-muted-foreground">Viewed your profile · just now</p></div>
        </Panel>
      </motion.div>
    </div>
  );
  if (reduce) {
    return (
      <section className="bg-dashboard-ink px-6 py-24 text-dashboard-on-ink">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-12"><p className="lx-story-title lg:col-span-7">{MANIFESTO}</p><div className="lg:col-span-5">{Phone}</div></div>
      </section>
    );
  }
  return (
    <section ref={ref} className="relative bg-dashboard-ink lg:h-[160vh] text-dashboard-on-ink" aria-label="Why Lansa">
      <div className="flex items-center overflow-hidden px-6 pb-10 pt-16 md:px-12 lg:sticky lg:top-0 lg:min-h-[100svh] lg:py-16">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-12 lg:grid-cols-12">
          <p className="lx-story-title lg:col-span-7">
            {words.map((w, i) => { const s = i / words.length; return <Word key={i} word={w} progress={scrollYProgress} range={[s * 0.8, s * 0.8 + 0.12]} />; })}
          </p>
          <div className="hidden lg:col-span-5 lg:block">{Phone}</div>
        </div>
      </div>
      <div className="px-6 pb-16 pt-2 lg:hidden">{Phone}</div>
    </section>
  );
}

/* ---------- 2. Behind the curtain: photo + live interface per step ---------- */
function BuilderUI({ p }: { p: MotionValue<number> }) {
  const width = useTransform(p, [0.2, 0.6], ["18%", "92%"]);
  const pct = useTransform(p, [0.2, 0.6], [18, 92]);
  const pctText = useTransform(pct, (v) => `${Math.round(v)}%`);
  const rows = ["About you", "Experience · 3 roles", "Skills · Excel, Customer care", "Education"];
  return (
    <Panel className="w-[300px]">
      <div className="flex items-center gap-3">
        <img src={p7} alt="" className="h-12 w-12 rounded-full object-cover" />
        <div><p className="font-urbanist font-extrabold">Shanice Martina</p><p className="text-xs text-muted-foreground">Customer Success · Willemstad</p></div>
      </div>
      <div className="mt-4 flex items-center justify-between text-xs font-bold"><span>Profile strength</span><motion.span className="text-primary">{pctText}</motion.span></div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted"><motion.div style={{ width }} className="h-full rounded-full bg-primary" /></div>
      <ul className="mt-4 space-y-2">
        {rows.map((r, i) => (
          <motion.li key={r} initial={{ opacity: 0, x: -16 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.2 + i * 0.15 }}
            className="flex items-center gap-2 rounded-xl bg-muted/60 px-3 py-2 text-sm">
            <Check className="h-4 w-4 text-secondary" />{r}
          </motion.li>
        ))}
      </ul>
      <div className="mt-3 flex items-center gap-2 rounded-xl border border-dashed border-primary/40 px-3 py-2 text-xs text-primary"><Sparkles className="h-4 w-4" />AI suggestion: add your biggest win</div>
    </Panel>
  );
}

function ExamUI({ p }: { p: MotionValue<number> }) {
  const sec = useTransform(p, [0.2, 0.7], [40, 6]);
  const secText = useTransform(sec, (v) => `0:${String(Math.round(v)).padStart(2, "0")}`);
  const badge = useTransform(p, [0.55, 0.7], [0, 1]);
  const opts = ["Escalate immediately", "Acknowledge and clarify the need", "Offer a discount", "Transfer the call"];
  return (
    <Panel className="relative w-[300px]">
      <div className="flex items-center justify-between text-xs font-bold text-muted-foreground"><span>Hospitality · Q 9 of 15</span><span className="flex items-center gap-1 text-primary"><Clock className="h-3.5 w-3.5" /><motion.span>{secText}</motion.span></span></div>
      <p className="mt-3 font-urbanist font-extrabold leading-snug">A guest is upset about a late booking. What's your first step?</p>
      <div className="mt-3 space-y-2">
        {opts.map((o, i) => (
          <div key={o} className={`rounded-xl border px-3 py-2 text-sm ${i === 1 ? "border-secondary bg-secondary/10 font-semibold text-secondary" : "border-border"}`}>{o}</div>
        ))}
      </div>
      <motion.div style={{ opacity: badge, scale: badge }} className="absolute -right-6 -top-6 flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 font-urbanist text-sm font-extrabold text-primary-foreground shadow-xl">
        <BadgeCheck className="h-4 w-4" />Lansa Certified
      </motion.div>
    </Panel>
  );
}

function DiscoverUI({ p }: { p: MotionValue<number> }) {
  const match = useTransform(p, [0.5, 0.65], [0, 1]);
  const cardX = useTransform(p, [0.35, 0.55], [0, 40]);
  const cardR = useTransform(p, [0.35, 0.55], [0, 8]);
  return (
    <div className="relative w-[280px]">
      <motion.div style={{ x: cardX, rotate: cardR }} className="overflow-hidden rounded-3xl border border-border bg-card shadow-2xl">
        <div className="relative aspect-[4/5]">
          <img src={p4} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-dashboard-ink/90 to-transparent p-4 text-dashboard-on-ink">
            <p className="flex items-center gap-1 font-urbanist text-xl font-extrabold">Jurgen R. <BadgeCheck className="h-5 w-5 text-primary" /></p>
            <p className="text-xs opacity-90">Junior Accountant · Punda</p>
            <div className="mt-2 flex gap-1.5">{["Excel", "Payroll", "Papiamentu"].map((s) => <span key={s} className="rounded-full bg-background/20 px-2 py-0.5 text-[11px]">{s}</span>)}</div>
          </div>
        </div>
        <div className="flex justify-center gap-4 p-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-border"><X className="h-5 w-5" /></span>
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground"><Heart className="h-5 w-5" /></span>
        </div>
      </motion.div>
      <motion.div style={{ opacity: match, y: useTransform(match, [0, 1], [20, 0]) }} className="absolute -bottom-8 -left-10">
        <Panel className="flex w-64 items-center gap-3 p-3">
          <MessageCircle className="h-5 w-5 text-secondary" />
          <p className="text-sm"><b className="font-urbanist">It's a match.</b> Say bon dia to Jurgen →</p>
        </Panel>
      </motion.div>
    </div>
  );
}

const CHAPTERS = [
  { n: "01", kicker: "Build", title: "Tell your real story.", body: "Guided prompts and gentle AI turn your background, even an untraditional one, into a profile that lands.", photo: workPhoto, UI: BuilderUI },
  { n: "02", kicker: "Get certified", title: "Prove what you know.", body: "A timed sector exam. Pass once and the verified badge follows your profile everywhere employers look.", photo: examPhoto, UI: ExamUI },
  { n: "03", kicker: "Get discovered", title: "The right employer comes to you.", body: "Certified, verified profiles surface to companies. They show interest, you decide when to talk.", photo: discoverPhoto, UI: DiscoverUI },
] as const;

function Chapter({ c, index }: { c: (typeof CHAPTERS)[number]; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const s = useSpring(scrollYProgress, { stiffness: 80, damping: 20, mass: 0.4 });
  const numY = useTransform(s, [0, 1], ["30%", "-60%"]);
  const photoY = useTransform(s, [0, 1], ["12%", "-12%"]);
  const photoScale = useTransform(s, [0, 0.5, 1], [1.15, 1, 1.05]);
  const uiY = useTransform(s, [0, 1], ["40%", "-30%"]);
  const textY = useTransform(s, [0, 0.5, 1], [80, 0, -40]);
  const textOpacity = useTransform(s, [0.1, 0.35, 0.75, 0.95], [0, 1, 1, 0.2]);
  const flip = index % 2 === 1;
  const UI = c.UI;
  return (
    <div ref={ref} className="relative grid items-center gap-8 py-10 md:gap-10 md:py-16 md:grid-cols-12">
      <motion.span aria-hidden style={{ y: numY }} className={`lx-story-number pointer-events-none absolute hidden md:block top-1/2 -translate-y-1/2 text-dashboard-ink/[0.06] ${flip ? "right-0" : "left-0"}`}>{c.n}</motion.span>
      <div className={`relative md:col-span-7 ${flip ? "md:order-2" : ""}`}>
        <motion.div style={{ y: photoY }} className="relative mx-auto aspect-[4/5] w-[86%] max-w-[500px] overflow-hidden rounded-[2.5rem] shadow-2xl">
          <motion.img src={c.photo} alt="" aria-hidden loading="lazy" style={{ scale: photoScale }} className="h-full w-full object-cover" />
        </motion.div>
        <motion.div style={{ y: uiY }} className={`absolute bottom-[4%] z-10 ${flip ? "left-0" : "right-0"} origin-bottom scale-[0.82] sm:scale-100`}>
          <UI p={scrollYProgress} />
        </motion.div>
      </div>
      <motion.div style={{ y: textY, opacity: textOpacity }} className={`relative z-10 md:col-span-5 ${flip ? "md:order-1" : ""}`}>
        <p className="mb-4 font-urbanist text-sm font-bold uppercase tracking-[0.25em] text-secondary">{c.n} · {c.kicker}</p>
        <h3 className="lx-story-title text-dashboard-ink">{c.title}</h3>
        <p className="mt-4 max-w-lg font-public-sans text-base leading-relaxed text-muted-foreground md:mt-6 md:text-xl">{c.body}</p>
      </motion.div>
    </div>
  );
}

export function ChapterStory() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const bar = useSpring(scrollYProgress, { stiffness: 100, damping: 30 });
  return (
    <section ref={ref} className="relative overflow-hidden bg-background px-6 md:px-12" aria-labelledby="how-lansa-works">
      <div className="relative mx-auto max-w-7xl pt-14 md:pt-16">
        <span className="pointer-events-none absolute right-0 top-10 hidden h-56 w-72 lg:block" aria-hidden="true"><ConfettiField count={12} seed={31} /></span>
        <p className="mb-4 font-urbanist text-sm font-bold uppercase tracking-[0.25em] text-primary">Behind the curtain</p>
        <h2 id="how-lansa-works" className="scroll-mt-28 lx-story-giant max-w-4xl text-dashboard-ink">Three steps. <span className="text-primary">One honest shortcut.</span></h2>
      </div>
      <div className="sticky top-0 z-20 mx-auto mt-10 h-1 max-w-7xl overflow-hidden rounded-full bg-muted"><motion.div style={{ scaleX: bar }} className="h-full origin-left bg-primary" /></div>
      <div className="mx-auto max-w-7xl">{CHAPTERS.map((c, i) => <Chapter key={c.n} c={c} index={i} />)}</div>
    </section>
  );
}

/* ---------- 3. Employer workspace: one clear story, three steps, one product view ---------- */
const STEPS = [
  { icon: Search, title: "Search certified talent", body: "Every profile you see has passed a Lansa sector exam and been verified." },
  { icon: Users, title: "Shortlist in one pipeline", body: "Move people from New to Interview to Matched, no spreadsheets, no CV pile." },
  { icon: MessageCircle, title: "Talk when it's mutual", body: "Chat opens once both sides say yes, so every conversation is wanted." },
] as const;

const TILES = [
  { icon: Sparkles, title: "AI Profile Builder", body: "Guided prompts turn a story into a complete profile in minutes." },
  { icon: Briefcase, title: "Resume Studio", body: "Designer-quality resumes, exported as print-ready PDF." },
  { icon: BadgeCheck, title: "Lansa Certification", body: "Sector exams and a verified badge employers trust." },
  { icon: TrendingUp, title: "Smart Discovery", body: "Companies browse certified talent. Real conversations follow." },
] as const;

const PIPE = [
  { name: "Shanice M.", role: "Customer Success", stage: "Interview", img: p7 },
  { name: "Jurgen R.", role: "Junior Accountant", stage: "Matched", img: p4 },
  { name: "Gabriela S.", role: "Front Desk", stage: "New", img: gabrielaPortrait.url },
];

function StepView({ step }: { step: number }) {
  if (step === 0)
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 rounded-full bg-muted px-4 py-2.5 text-sm text-dashboard-ink/70"><Search className="h-4 w-4" />Hospitality · Willemstad</div>
        {PIPE.map((r) => (
          <div key={r.name} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
            <img src={r.img} alt="" className="h-11 w-11 rounded-full object-cover" />
            <div className="min-w-0 flex-1"><p className="text-sm font-bold">{r.name}</p><p className="text-xs text-muted-foreground">{r.role}</p></div>
            <span className="flex items-center gap-1 rounded-full bg-secondary/10 px-2.5 py-1 text-xs font-semibold text-secondary"><BadgeCheck className="h-3.5 w-3.5" />Certified</span>
          </div>
        ))}
      </div>
    );
  if (step === 1)
    return (
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {(["New", "Interview", "Matched"] as const).map((col, ci) => {
          const people = PIPE.filter((r) => r.stage === col);
          return (
            <div key={col} className="flex flex-col rounded-2xl bg-home-mist/70 p-2 sm:p-2.5">
              <div className="mb-2 flex items-center justify-between gap-1 px-0.5">
                <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-dashboard-ink/70">
                  <span aria-hidden className={`h-1.5 w-1.5 rounded-full bg-dashboard-ink ${["opacity-25", "opacity-55", "opacity-100"][ci]}`} />
                  {col}
                </p>
                <span className="font-urbanist text-[10px] font-extrabold tabular-nums text-dashboard-ink/40">{people.length}</span>
              </div>
              <div className="flex-1 space-y-2">
                {people.map((r) => (
                  <div key={r.name} className="rounded-xl bg-card p-1.5 shadow-sm ring-1 ring-dashboard-ink/5">
                    <img src={r.img} alt="" className="aspect-square w-full rounded-lg object-cover" />
                    <p className="mt-1.5 truncate px-0.5 text-center text-[11px] font-bold leading-tight">{r.name}</p>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  return (
    <div className="rounded-2xl bg-card p-4">
      <div className="mb-4 flex items-center gap-3 border-b border-border pb-3">
        <img src={p4} alt="" className="h-10 w-10 rounded-full object-cover" />
        <div><p className="text-sm font-bold">Jurgen R.</p><p className="text-xs text-secondary">Matched · both interested</p></div>
      </div>
      <div className="space-y-2 text-sm">
        <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-sm bg-home-mist px-3 py-2">Bon dia Jurgen! Free for a call Thursday?</p>
        <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-dashboard-ink px-3 py-2 text-dashboard-on-ink">Yes! 10am works great.</p>
      </div>
    </div>
  );
}

export function CapabilitiesStory() {
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [step, setStep] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (typeof window !== "undefined" && !window.matchMedia("(min-width: 1024px)").matches) return;
    setStep(v < 0.34 ? 0 : v < 0.67 ? 1 : 2);
  });

  return (
    <section className="bg-background text-dashboard-ink" aria-labelledby="for-employers">
      <div ref={ref} className={reduce ? "" : "relative lg:h-[180vh]"}>
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:gap-12 md:px-12 md:py-16 lg:sticky lg:top-0 lg:min-h-[100svh] lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <p className="font-urbanist text-sm font-bold uppercase tracking-[0.25em] text-secondary">For employers</p>
            <h2 id="for-employers" className="lx-story-title mt-3">Hire certified people in three steps.</h2>
            <ol className="mt-8 hidden border-l-2 md:mt-10 border-border lg:block">
              {STEPS.map((st, i) => {
                const on = i === step;
                return (
                  <li key={st.title} className="relative">
                    <span aria-hidden className={`absolute -left-[2px] top-0 h-full w-[2px] origin-top bg-dashboard-ink transition-transform duration-500 ${on ? "scale-y-100" : "scale-y-0"}`} />
                    <button type="button" onClick={() => setStep(i)} aria-current={on}
                      className="flex w-full gap-5 py-4 pl-6 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary">
                      <span className={`font-urbanist text-3xl font-black tabular-nums transition-colors ${on ? "text-dashboard-ink" : "text-dashboard-ink/25"}`}>0{i + 1}</span>
                      <span>
                        <span className={`block font-urbanist text-xl font-extrabold transition-colors ${on ? "" : "text-dashboard-ink/50"}`}>{st.title}</span>
                        <span className={`mt-1 block text-[15px] leading-relaxed text-dashboard-ink/75 ${on ? "" : "hidden"}`}>{st.body}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
            <div className="mt-6 lg:hidden">
              <div role="tablist" aria-label="Hiring steps" className="grid grid-cols-3 gap-1 rounded-full bg-muted p-1">
                {STEPS.map((st, i) => (
                  <button key={st.title} type="button" role="tab" aria-selected={i === step} onClick={() => setStep(i)}
                    className={`min-h-[44px] rounded-full font-urbanist text-sm font-extrabold transition-colors ${i === step ? "bg-dashboard-ink text-dashboard-on-ink shadow" : "text-dashboard-ink/60"}`}>
                    Step {i + 1}
                  </button>
                ))}
              </div>
              <motion.div key={`m-${step}`} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                <h3 className="mt-5 font-urbanist text-2xl font-extrabold tracking-tight">{STEPS[step].title}</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-dashboard-ink/75">{STEPS[step].body}</p>
                <div className="mt-5 overflow-hidden rounded-3xl bg-card shadow-xl shadow-dashboard-ink/15 ring-1 ring-border">
                  <div className="relative h-28">
                    <img src={hirePhoto} alt="" className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-dashboard-ink/80 to-dashboard-ink/10" />
                    <div className="absolute inset-x-4 bottom-3 flex items-end justify-between text-dashboard-on-ink">
                      <div><p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">Open role</p><p className="font-urbanist text-lg font-extrabold">Customer Success Lead</p></div>
                      <span className="flex items-center gap-1 rounded-full bg-card/95 px-2.5 py-1 text-[11px] font-bold text-dashboard-ink"><BadgeCheck className="h-3.5 w-3.5 text-secondary" />Verified</span>
                    </div>
                  </div>
                  <div className="p-3"><StepView step={step} /></div>
                </div>
                <p className="mt-2 text-center text-xs text-dashboard-ink/60">Illustrative preview with sample names.</p>
              </motion.div>
            </div>
            <button type="button" onClick={() => navigate("/signup")}
              className="group mt-8 flex min-h-[56px] w-full justify-center sm:w-auto sm:justify-start md:mt-10 items-center gap-3 rounded-full bg-dashboard-ink px-8 font-urbanist text-lg font-bold text-dashboard-on-ink transition-transform hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-dashboard-ink/30">
              Start hiring free<ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
          <div className="relative hidden lg:col-span-7 lg:block">
            <div className="relative overflow-hidden rounded-[2.5rem]">
              <img src={hirePhoto} alt="A meeting table set for an interview, with a resume folder and two coffees" className="h-[600px] w-full object-cover sm:h-[560px] md:h-[640px]" />
              <div className="absolute inset-0 bg-gradient-to-t from-dashboard-ink/70 via-dashboard-ink/10 to-transparent" />
              <div className="absolute inset-x-4 bottom-4 md:inset-x-auto md:bottom-8 md:right-8 md:w-[440px]">
                <div className="overflow-hidden rounded-3xl bg-card shadow-2xl shadow-dashboard-ink/40">
                  <div className="flex items-center justify-between border-b border-border px-5 py-4">
                    <div><p className="text-xs font-semibold uppercase tracking-wider text-secondary">Open role</p><p className="font-urbanist text-lg font-extrabold">Customer Success Lead</p></div>
                    <div className="flex gap-1">{[0, 1, 2].map((i) => <span key={i} className={`h-1.5 w-6 rounded-full transition-colors ${i <= step ? "bg-dashboard-ink" : "bg-border"}`} />)}</div>
                  </div>
                  <motion.div key={step} initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="min-h-[250px] p-3 sm:p-4">
                    <StepView step={step} />
                  </motion.div>
                </div>
              </div>
              <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-card/95 px-3 py-1.5 text-xs sm:left-5 sm:top-5 sm:px-4 sm:py-2 sm:text-sm font-bold shadow-lg backdrop-blur">
                <BadgeCheck className="h-4 w-4 text-secondary" />Every candidate certified &amp; verified
              </div>
            </div>
            <p className="mt-3 text-center text-xs text-dashboard-ink/60">Illustrative preview with sample names.</p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-5 pb-16 md:px-12 md:pb-20">
        <div className="grid divide-y divide-border rounded-[2rem] bg-dashboard-ink text-dashboard-on-ink sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x lg:divide-dashboard-on-ink/15">
          {TILES.map((t) => (
            <article key={t.title} className="p-6 md:p-7">
              <t.icon className="h-6 w-6 text-dashboard-on-ink/80" />
              <h3 className="mt-4 font-urbanist text-xl font-extrabold tracking-tight">{t.title}</h3>
              <p className="mt-2 font-public-sans text-sm leading-relaxed text-dashboard-on-ink/75">{t.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
