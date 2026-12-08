import { useEffect, useRef, useState } from "react";
import { Check, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfettiBurst } from "@/components/common/BrandConfetti";
import { CertBadgeBurst } from "@/components/certification/CertBadgeBurst";
import { certSector } from "@/lib/certification/certificateModel";
import {
  EMPLOYER_PLANS, MENTOR_PLANS, MENTOR_TIERS, TALENT_ITEMS, employerPlan, mentorPlanFor, talentBill, xcg,
} from "@/lib/pricing/pricingModel";

/** Fires the confetti once each time `on` turns true. */
function useBurst(on: boolean) {
  const [run, setRun] = useState(0);
  const was = useRef(on);
  useEffect(() => {
    if (on && !was.current) setRun((n) => n + 1);
    was.current = on;
  }, [on]);
  return run;
}

/* ── People looking for work: add things to a bill that never leaves XCG 0 ── */
export function TalentBill({ onStart }: { onStart: () => void }) {
  const [picked, setPicked] = useState<string[]>(["profile"]);
  const bill = talentBill(picked);
  const run = useBurst(bill.complete);
  const toggle = (key: string) => setPicked((now) => (now.includes(key) ? now.filter((k) => k !== key) : [...now, key]));
  const left = TALENT_ITEMS.length - bill.lines.length;

  return (
    <div className="pz-tool">
      <div className="pz-picks" role="group" aria-label="What you would use">
        {TALENT_ITEMS.map((item) => (
          <button key={item.key} type="button" className="pz-pick" aria-pressed={picked.includes(item.key)} onClick={() => toggle(item.key)}>
            <span className="pz-check" aria-hidden="true"><Check size={15} strokeWidth={3} /></span>
            <span><b>{item.label}</b><small>{item.detail}</small></span>
          </button>
        ))}
      </div>

      <div className="pz-card pz-receipt" aria-live="polite">
        <ConfettiBurst run={run} reach={170} />
        <p className="pz-receipt-title">Your bill</p>
        <div className="pz-lines">
          {bill.lines.length === 0 && <p className="pz-empty">Tap something you would use to add it here.</p>}
          {bill.lines.map((item) => (
            <div key={item.key} className="pz-line">
              <span>{item.label}</span>
              <span>{item.usualPrice != null && <s>{xcg(item.usualPrice)}</s>}{xcg(item.price)}</span>
            </div>
          ))}
        </div>
        <div className="pz-total">
          <span>You pay</span>
          <output data-testid="talent-total">{xcg(bill.total)}</output>
        </div>
        <p className={`pz-note ${bill.complete ? "is-lagoon" : ""}`}>
          {bill.complete
            ? "That is everything, and it is still XCG 0. You never pay to look for work on LANSA."
            : `Still ${xcg(bill.total)}. Add the other ${left} and watch the total.`}
        </p>
        <Button className="mt-5 h-12 w-full text-base" onClick={onStart}>Create your free profile</Button>
      </div>
    </div>
  );
}

/* ── Employers: pick a commitment and see what it really costs ── */
const EMPLOYER_INCLUDED = [
  "Unlimited candidate swipes", "Job posting wizard", "In-app messaging", "Browse LANSA certified candidates",
  "AI candidate summaries", "Priority job listings", "Hiring analytics dashboard", "Dedicated onboarding support",
];

export function EmployerPlanPicker({ months, onMonths, onStart }: { months: number; onMonths: (m: number) => void; onStart: () => void }) {
  const plan = employerPlan(months);
  const longest = EMPLOYER_PLANS[EMPLOYER_PLANS.length - 1].months;
  const run = useBurst(plan.months === longest);

  return (
    <div className="pz-tool">
      <div>
        <div className="pz-plans" role="radiogroup" aria-label="How long you want to hire">
          {EMPLOYER_PLANS.map((p) => {
            const option = employerPlan(p.months);
            return (
              <button key={p.months} type="button" role="radio" className="pz-plan" aria-checked={plan.months === p.months} onClick={() => onMonths(p.months)}>
                <span className="pz-plan-top">
                  <b>{p.months} months {option.savedPercent > 0 && <span className={`pz-badge ml-2 ${p.months === longest ? "is-mango" : ""}`}>Save {option.savedPercent}%</span>}</b>
                  <span>{xcg(p.monthly)} <small>a month</small></span>
                </span>
                <span className="pz-bar" aria-hidden="true"><i style={{ ["--w" as string]: `${Math.round(option.barShare * 100)}%` }} /></span>
              </button>
            );
          })}
        </div>
        <p className="pz-note mt-4">
          Open beta: selected pilot companies are using LANSA free for a limited time.{" "}
          <button type="button" onClick={onStart}>Apply</button>
        </p>
        <ul className="pz-list sm:grid-cols-2">
          {EMPLOYER_INCLUDED.map((f) => <li key={f}><Check size={17} strokeWidth={2.6} aria-hidden="true" />{f}</li>)}
        </ul>
      </div>

      <div className="pz-card pz-receipt" aria-live="polite">
        <ConfettiBurst run={run} reach={170} />
        <p className="pz-receipt-title">Your plan</p>
        <div className="pz-total mt-4">
          <span>You pay</span>
          <output data-testid="employer-monthly">{xcg(plan.monthly)} <small>a month</small></output>
        </div>
        <div className="pz-lines">
          <div className="pz-line"><span>Commitment</span><span>{plan.months} months</span></div>
          <div className="pz-line"><span>Total for {plan.months} months</span><span data-testid="employer-total">{xcg(plan.total)}</span></div>
          <div className="pz-line"><span>Hiring tools included</span><span>All {EMPLOYER_INCLUDED.length}</span></div>
        </div>
        <p className={`pz-note ${plan.savedAmount > 0 ? "is-lagoon" : ""}`} data-testid="employer-saving">
          {plan.savedAmount > 0
            ? `You save ${xcg(plan.savedAmount)} compared with paying the 3-month rate for ${plan.months} months.`
            : "This is the shortest commitment. Choose 6 or 12 months to pay less each month."}
        </p>
        <Button className="mt-5 h-12 w-full text-base" onClick={onStart}>Get started with {plan.months} months</Button>
      </div>
    </div>
  );
}

/* ── Mentors: answer three things, see which plan fits ── */
const AMOUNTS = [
  { items: 1, label: "One of each" },
  { items: 3, label: "Up to three" },
  { items: Infinity, label: "As many as I like" },
];

export function MentorPlanFinder({ onStart }: { onStart: () => void }) {
  const [items, setItems] = useState(1);
  const [link, setLink] = useState(false);
  const [featured, setFeatured] = useState(false);
  const fit = mentorPlanFor({ items, link, featured });

  return (
    <div className="mt-9 grid gap-8">
      <div className="pz-card p-5 sm:p-7 grid gap-6 lg:grid-cols-2">
        <div>
          <p className="pz-ask" id="pz-mentor-amount">How many videos and documents do you want to share?</p>
          <div className="pz-seg" role="radiogroup" aria-labelledby="pz-mentor-amount">
            {AMOUNTS.map((a) => (
              <button key={a.label} type="button" role="radio" aria-checked={items === a.items} onClick={() => setItems(a.items)}>{a.label}</button>
            ))}
          </div>
        </div>
        <div className="pz-picks">
          <button type="button" className="pz-pick" aria-pressed={link} onClick={() => setLink((v) => !v)}>
            <span className="pz-check" aria-hidden="true"><Check size={15} strokeWidth={3} /></span>
            <span><b>Link to my own site or course</b><small>Send learners to where you sell or teach</small></span>
          </button>
          <button type="button" className="pz-pick" aria-pressed={featured} onClick={() => setFeatured((v) => !v)}>
            <span className="pz-check" aria-hidden="true"><Check size={15} strokeWidth={3} /></span>
            <span><b>Be featured by LANSA</b><small>Promotional appearances across the app</small></span>
          </button>
        </div>
      </div>

      <div className="pz-tiers" aria-live="polite">
        {MENTOR_TIERS.map((tier) => {
          const plan = MENTOR_PLANS[tier];
          const amount = plan.items === Infinity ? "Unlimited" : plan.items;
          const rows: [boolean, string][] = [
            [true, `${amount} video${plan.items === 1 ? "" : "s"}`],
            [true, `${amount} document${plan.items === 1 ? "" : "s"} in Resources`],
            [plan.link, "Link to your own site or course"],
            [plan.featured, "Promotional appearances"],
          ];
          return (
            <article key={tier} className="pz-card pz-tier" data-fit={fit === tier} data-testid={`mentor-${tier}`}>
              <div className="flex items-center justify-between gap-3">
                <h3>{plan.label}</h3>
                {fit === tier && <span className="pz-badge">Fits you</span>}
              </div>
              <p className="pz-price">{xcg(plan.monthly)} {plan.monthly > 0 && <small>a month</small>}</p>
              <ul className="pz-list">
                {rows.map(([on, text]) => (
                  <li key={text} className={on ? "" : "is-off"}>
                    {on ? <Check size={17} strokeWidth={2.6} aria-hidden="true" /> : <Minus size={17} aria-hidden="true" />}
                    <span>{text}{!on && <span className="sr-only"> (not included)</span>}</span>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
      <div><Button className="h-12 px-8 text-base" onClick={onStart}>Start as a mentor</Button></div>
    </div>
  );
}

/* ── Certification: pick a field, watch its seal ── */
const SECTORS = ["office", "service", "technical", "digital"] as const;
const SECTOR_DOT: Record<(typeof SECTORS)[number], string> = { office: "var(--lansa-blue)", service: "var(--lansa-coral)", technical: "var(--lansa-lagoon)", digital: "var(--lansa-mango)" };

export function CertSealPicker() {
  const [sector, setSector] = useState<(typeof SECTORS)[number]>("office");
  const name = certSector(sector).name;
  return (
    <div>
      <div className="pz-sectors" role="group" aria-label="Fields of work with an exam">
        {SECTORS.map((s) => (
          <button key={s} type="button" className="pz-sector" aria-pressed={sector === s} onClick={() => setSector(s)}>
            <i style={{ ["--dot" as string]: SECTOR_DOT[s] }} aria-hidden="true" />{certSector(s).name}
          </button>
        ))}
      </div>
      <div className="pz-card pz-seal">
        <CertBadgeBurst key={sector} sector={sector} size={104} label={`LANSA certified seal for ${name} work`} />
        <p><b>LANSA certified for {name} work</b>One seal for each exam passed. Tap the seal to see it land again.</p>
      </div>
    </div>
  );
}
