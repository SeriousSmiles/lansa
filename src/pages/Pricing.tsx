import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { BrandArt, type IllustrationName } from "@/components/common/Illustration";
import { ConfettiField } from "@/components/common/BrandConfetti";
import { CertSealPicker, EmployerPlanPicker, MentorPlanFinder, TalentBill } from "@/components/pricing/PricingTools";
import {
  AUDIENCES, CERTIFICATION_USUAL_FEE, EMPLOYER_FROM, MENTOR_PLANS, audienceFromParam, employerPlan, xcg, type Audience,
} from "@/lib/pricing/pricingModel";

const TABS: Record<Audience, { label: string; price: string }> = {
  talent: { label: "I'm looking for work", price: `${xcg(0)}, always` },
  employer: { label: "I'm hiring", price: `From ${xcg(EMPLOYER_FROM)} a month` },
  mentor: { label: "I teach or coach", price: `From ${xcg(MENTOR_PLANS.free.monthly)} a month` },
};

type Copy = {
  art: IllustrationName; artAlt: string;
  eyebrow: string; title: [string, string]; lede: string;
  tool: { eyebrow: string; title: [string, string]; lede: string };
  cert: { title: [string, string]; lede: string };
  close: { title: [string, string]; lede: string; cta: string; href: string };
};

const COPY: Record<Audience, Copy> = {
  talent: {
    art: "pricingTalent", artAlt: "A smiling woman checks her phone on the Willemstad waterfront",
    eyebrow: "Pricing for people looking for work", title: ["Free for talent.", "Always."],
    lede: "Build your profile, prove your skills and get found by employers in Curaçao. You never pay to look for work.",
    tool: { eyebrow: "Try it", title: ["Add up", "what it costs you."], lede: "Tap everything you would use. The bill on the right keeps count." },
    cert: { title: ["Certification", "gets you seen."], lede: `Pass an exam in your field and employers on LANSA can find you. Exams are free right now; the usual fee is ${xcg(CERTIFICATION_USUAL_FEE)}.` },
    close: { title: ["Your next job", "starts at XCG 0."], lede: "Create your profile today and add your certification when you are ready.", cta: "Create your free profile", href: "/signup" },
  },
  employer: {
    art: "pricingEmployer", artAlt: "A shop owner shakes hands with a newly hired team member",
    eyebrow: "Pricing for employers", title: ["One plan.", "Every hiring tool."],
    lede: "Reach certified, verified talent in Curaçao. Choose how long you want to hire; the longer you stay, the less you pay each month.",
    tool: { eyebrow: "Try it", title: ["Pick how long", "you want to hire."], lede: "Every option includes the same tools. Only the monthly price changes." },
    cert: { title: ["Everyone you see", "is certified."], lede: "Every candidate in your feed has passed a LANSA exam and been verified, so your shortlist starts qualified." },
    close: { title: ["Meet people", "ready to work."], lede: "See how LANSA fits your hiring, or start with the plan you picked.", cta: "See LANSA for business", href: "/for-business" },
  },
  mentor: {
    art: "pricingMentor", artAlt: "A mentor records a lesson on her phone at her desk",
    eyebrow: "Pricing for mentors", title: ["Teach for free.", "Grow when ready."],
    lede: "Share what you know with people building their careers. Start with one video at no cost and move up when you want more reach.",
    tool: { eyebrow: "Try it", title: ["Find the plan", "that fits how you teach."], lede: "Answer three quick things and the right plan lights up." },
    cert: { title: ["Your lessons", "help people get there."], lede: "Members use Resources while they build their profile and prepare for work in four fields. Your videos and guides sit right there." },
    close: { title: ["Share what", "you know."], lede: "Set up your mentor profile and publish your first lesson for free.", cta: "Start as a mentor", href: "/signup" },
  },
};

type Faq = { q: string; a: string; for: Audience | "all" };
const FAQS: Faq[] = [
  { for: "talent", q: "Is Lansa really free for professionals?", a: "Yes. Creating your profile, generating your CV, discovering jobs, and messaging are all completely free. Certification exams are free right now too, for a limited time. Certification is what gets you in front of employers." },
  { for: "all", q: "What is XCG?", a: "XCG stands for Caribbean Guilder, the official currency of Curaçao and Sint Maarten. All Lansa pricing is shown in XCG." },
  { for: "employer", q: "How does the business commitment model work?", a: "Employers choose a commitment period: 3, 6, or 12 months. The longer the commitment, the lower the monthly rate. All plans include the full feature set: unlimited swipes, AI summaries, analytics, and more." },
  { for: "employer", q: "Is there a free plan for employers?", a: "There is no free tier for employers. However, we're currently in open beta and offering select pilot companies free access for a limited time. Contact us to learn if you qualify." },
  { for: "all", q: "What does 'Lansa Certified' mean?", a: "Lansa Certified means a candidate has passed one or more industry-specific exams on our platform. It gives employers confidence that the person has verified, practical skills." },
  { for: "employer", q: "Can I cancel my business subscription?", a: "Your subscription runs for the duration of your chosen commitment period (3, 6, or 12 months). You can choose not to renew at the end of your term. No auto-renewal surprises." },
  { for: "mentor", q: "What do mentors pay?", a: `Mentors can share one video and one document for free. Starter is ${xcg(MENTOR_PLANS.starter.monthly)} a month for three of each plus a link to your own site or course. Pro is ${xcg(MENTOR_PLANS.pro.monthly)} a month for unlimited videos and documents, your link, and promotional appearances.` },
];

const Title = ({ as: Tag, lines, className }: { as: "h1" | "h2"; lines: [string, string]; className: string }) => (
  <Tag className={className}>{lines[0]} <em className="block">{lines[1]}</em></Tag>
);

const Pricing = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const audience = audienceFromParam(params.get("audience"));
  const months = employerPlan(params.get("plan")).months;
  const [allFaqs, setAllFaqs] = useState(false);
  const copy = COPY[audience];

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    next.set(key, value);
    setParams(next, { replace: true, preventScrollReset: true });
  };
  const faqs = allFaqs ? FAQS : FAQS.filter((f) => f.for === audience || f.for === "all");
  const swap = { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: 0.28 } };

  return (
    <div className="pz min-h-screen">
      <SEOHead
        title="Pricing for Job Seekers & Employers in Curaçao | Lansa"
        description="Lansa is free for job seekers in Curaçao. Certification exams are free for now. See clear XCG pricing for employer hiring plans and mentor plans, with no hidden fees."
        canonical="https://lansa.online/pricing"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />
      <LandingNavbar tone="light" />

      {/* Hero */}
      <section className="relative pt-28 pb-14 lg:pt-36 lg:pb-20">
        <div className="pz-wrap relative grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)] lg:gap-16">
          <div className="min-w-0">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={audience} {...swap}>
                <p className="pz-eyebrow">{copy.eyebrow}</p>
                <Title as="h1" className="pz-h1" lines={copy.title} />
                <p className="pz-lede">{copy.lede}</p>
              </motion.div>
            </AnimatePresence>
            <div className="pz-tabs" role="tablist" aria-label="Who are you?">
              {AUDIENCES.map((a) => (
                <button key={a} type="button" role="tab" className="pz-tab" aria-selected={audience === a} onClick={() => setParam("audience", a)}>
                  <strong>{TABS[a].label}</strong>
                  <span>{TABS[a].price}</span>
                </button>
              ))}
            </div>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={audience} {...swap} className="min-w-0">
              <BrandArt name={copy.art} alt={copy.artAlt} className="pz-art" eager seed={audience.length} />
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Interactive price tool */}
      <section className="pz-section pt-4 lg:pt-6" id="pricing-tool">
        <div className="pz-wrap">
          <p className="pz-eyebrow">{copy.tool.eyebrow}</p>
          <Title as="h2" className="pz-h2" lines={copy.tool.title} />
          <p className="pz-lede">{copy.tool.lede}</p>
          {audience === "talent" && <TalentBill onStart={() => navigate("/signup")} />}
          {audience === "employer" && <EmployerPlanPicker months={months} onMonths={(m) => setParam("plan", String(m))} onStart={() => navigate("/signup")} />}
          {audience === "mentor" && <MentorPlanFinder onStart={() => navigate("/signup")} />}
        </div>
      </section>

      {/* Certification */}
      <section className="pz-section pt-0 lg:pt-0">
        <div className="pz-wrap pz-cert">
          <BrandArt name="pricingCertified" alt="Two certified workers wearing the LANSA seal" className="pz-art" seed={5} />
          <div className="min-w-0">
            <p className="pz-eyebrow">LANSA certified</p>
            <Title as="h2" className="pz-h2" lines={copy.cert.title} />
            <p className="pz-lede">{copy.cert.lede}</p>
            <CertSealPicker />
          </div>
        </div>
      </section>

      {/* Questions */}
      <section className="pz-section pt-0 lg:pt-0">
        <div className="pz-wrap max-w-[860px]">
          <p className="pz-eyebrow">Questions</p>
          <h2 className="pz-h2">Answered <em>plainly.</em></h2>
          <Accordion type="single" collapsible className="mt-8">
            {faqs.map((f) => (
              <AccordionItem key={f.q} value={f.q} className="pz-faq-item border-0">
                <AccordionTrigger className="py-5 hover:no-underline">{f.q}</AccordionTrigger>
                <AccordionContent><p className="pb-2 pr-6">{f.a}</p></AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <button type="button" className="pz-linkbtn mt-4" aria-pressed={allFaqs} onClick={() => setAllFaqs((v) => !v)}>
            {allFaqs ? "Show only my questions" : "Show questions for everyone"}
          </button>
        </div>
      </section>

      {/* Closing */}
      <section className="pz-navy pz-section relative overflow-hidden">
        <ConfettiField count={12} seed={23} layout="ring" className="opacity-80" />
        <div className="pz-wrap pz-close relative">
          <div className="min-w-0">
            <p className="pz-eyebrow">Ready when you are</p>
            <Title as="h2" className="pz-h2" lines={copy.close.title} />
            <p className="pz-lede">{copy.close.lede}</p>
            <Button variant="pill-white" className="mt-7 h-12 px-8 text-base" onClick={() => navigate(copy.close.href)}>{copy.close.cta}</Button>
          </div>
          <div className="pz-close-art min-w-0">
            <BrandArt name="pricingTogether" alt="A manager and a candidate talk over coffee by the sea" confetti={0} />
          </div>
        </div>
      </section>

      <LandingFooter />
    </div>
  );
};

export default Pricing;
