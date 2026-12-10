import { useState } from "react";
import { Link } from "react-router-dom";
import { SEOHead } from "@/components/SEOHead";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { ConfettiField } from "@/components/common/BrandConfetti";
import { LansaIcon, type LansaIconName } from "@/components/common/LansaIcon";
import { AUDIENCE_LABEL, NEW_LOOK, NEW_LOOK_UPDATES, type Audience } from "../../supabase/functions/_shared/newLookContent";

const ICON: Record<string, LansaIconName> = {
  events: "events", swipe: "match", coach: "coach", learning: "learn", cert: "certified", profile: "resume", employer: "company", mentor: "video",
  look: "image", home: "home", feed: "feed", "phone-hiring": "jobs", notifications: "bell", emails: "mail", speed: "timer", pricing: "billing", insight: "chart",
};
const TONE: Record<Audience, string> = { everyone: "--lansa-coral", job_seeker: "--lansa-blue", employer: "--lansa-mango", mentor: "--lansa-lagoon" };
const INK: Record<Audience, string> = { everyone: "hsl(var(--lansa-coral-ink))", job_seeker: "hsl(215 80% 38%)", employer: "hsl(var(--lansa-mango-ink))", mentor: "hsl(var(--lansa-lagoon-ink))" };
const FILTERS: Array<Audience | "all"> = ["all", "job_seeker", "employer", "mentor"];

function AudienceBadge({ audience }: { audience: Audience }) {
  return (
    <span className="inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-extrabold leading-none tracking-wide"
      style={{ background: `hsl(var(${TONE[audience]}) / .16)`, color: INK[audience] }}>
      {AUDIENCE_LABEL[audience]}
    </span>
  );
}

export default function WhatsNew() {
  const [filter, setFilter] = useState<Audience | "all">("all");
  const shown = NEW_LOOK_UPDATES.filter((u) => filter === "all" || u.audiences.includes(filter) || u.audiences.includes("everyone"));
  const big = shown.filter((u) => u.layout !== "tile");
  const small = shown.filter((u) => u.layout === "tile");

  return (
    <div className="min-h-screen bg-white text-[#191f71]">
      <SEOHead
        title="What's new on Lansa | Lansa got a new look"
        description="Events, a new swipe to match, the LANSA coach, a learning library, redesigned certification and more. See every change on Lansa and who it is for."
        canonical="https://lansa.online/whats-new"
      />
      <LandingNavbar tone="light" />

      <section className="relative overflow-hidden px-4 pb-10 pt-28 lg:pb-14 lg:pt-36">
        <ConfettiField count={22} seed={5} />
        <div className="relative mx-auto max-w-3xl text-center">
          <p className="text-xs font-extrabold uppercase tracking-[0.16em]" style={{ color: "hsl(14 90% 55%)" }}>{NEW_LOOK.eyebrow}</p>
          <h1 className="mt-3 font-urbanist text-4xl font-black leading-[1.05] tracking-tight sm:text-6xl">{NEW_LOOK.title}</h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-[#1f2547] sm:text-lg">{NEW_LOOK.intro}</p>
          <div className="mt-7 flex flex-wrap justify-center gap-2" role="group" aria-label="Show changes for">
            {FILTERS.map((f) => (
              <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}
                className={`min-h-11 rounded-full border px-4 text-sm font-bold transition-colors ${filter === f ? "border-black bg-black text-white" : "border-black/15 bg-white text-black hover:bg-black/5"}`}>
                {f === "all" ? "All changes" : AUDIENCE_LABEL[f]}
              </button>
            ))}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 pb-20">
        <ul className="grid gap-4 md:grid-cols-2">
          {big.map((u) => (
            <li key={u.id} className="flex min-w-0 flex-col rounded-3xl border border-[#e4e9f5] bg-white p-6 sm:p-7">
              <div className="flex items-start gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl" style={{ background: `hsl(var(${TONE[u.audiences[0]]}) / .14)`, color: INK[u.audiences[0]] }}>
                  <LansaIcon name={ICON[u.id] ?? "check"} size={26} />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap gap-1.5">{u.audiences.map((a) => <AudienceBadge key={a} audience={a} />)}</div>
                  <h2 className="mt-2 font-urbanist text-2xl font-extrabold leading-tight">{u.title}</h2>
                </div>
              </div>
              <p className="mt-4 text-[15px] leading-relaxed text-[#1f2547]">{u.text}</p>
              {u.points && (
                <ul className="mt-3 space-y-2">
                  {u.points.map((pt, i) => (
                    <li key={pt} className="flex gap-2.5 text-sm leading-relaxed text-[#1f2547]">
                      <i aria-hidden="true" className="mt-[7px] h-2 w-2 shrink-0" style={{ borderRadius: i % 2 ? 8 : 3, background: `hsl(var(${["--lansa-mango", "--lansa-coral", "--lansa-lagoon", "--lansa-blue"][i % 4]}))` }} />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              )}
              <Link to={u.path} className="mt-auto inline-flex min-h-11 items-center pt-4 text-sm font-extrabold text-[hsl(215_85%_48%)] hover:underline">{u.linkLabel} →</Link>
            </li>
          ))}
        </ul>

        {small.length > 0 && (
          <>
            <h2 className="mb-4 mt-12 text-xs font-extrabold uppercase tracking-[0.16em]" style={{ color: "hsl(14 90% 55%)" }}>And there is more</h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {small.map((u) => (
                <li key={u.id} className="min-w-0 rounded-2xl border border-[#e4e9f5] bg-white p-5">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: `hsl(var(${TONE[u.audiences[0]]}) / .14)`, color: INK[u.audiences[0]] }}>
                      <LansaIcon name={ICON[u.id] ?? "check"} size={22} />
                    </span>
                    <div className="flex flex-wrap gap-1.5">{u.audiences.map((a) => <AudienceBadge key={a} audience={a} />)}</div>
                  </div>
                  <h3 className="mt-3 font-urbanist text-lg font-extrabold leading-tight">{u.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#1f2547]">{u.text}</p>
                </li>
              ))}
            </ul>
          </>
        )}

        <section className="relative mt-14 overflow-hidden rounded-3xl bg-[#191f71] px-6 py-12 text-center text-white">
          <ConfettiField count={14} seed={9} />
          <div className="relative">
            <h2 className="font-urbanist text-3xl font-black">See it for yourself</h2>
            <p className="mx-auto mt-2 max-w-md text-[15px] text-white/80">Open Lansa and try the new look.</p>
            <Link to="/dashboard" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-white px-7 text-base font-extrabold text-black hover:bg-white/90">Open Lansa</Link>
          </div>
        </section>
      </main>
      <LandingFooter />
    </div>
  );
}
