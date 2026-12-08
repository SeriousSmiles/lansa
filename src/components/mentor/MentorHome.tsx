import { Link } from "react-router-dom";
import { BrandArt } from "@/components/common/Illustration";
import { LansaIcon } from "@/components/common/LansaIcon";
import { useMentorVideos } from "@/hooks/useMentorVideos";
import { useMyDocuments } from "@/components/resources/useMentorDocuments";
import type { MentorProfile } from "@/hooks/useMentorProfile";
import { MENTOR_PLANS, xcg, type MentorTier } from "@/lib/pricing/pricingModel";
import { approvalCopy, mentorNextStep, plainBio, usage, type MentorTab } from "@/lib/mentor/mentorModel";
import { MentorEmpty, MentorLoading, MentorNote, MentorPanel, MentorPill, MentorStat } from "./mentorUi";

export function MentorHome({ profile, tier, name, onTab }: { profile: MentorProfile | null | undefined; tier: MentorTier; name: string; onTab: (t: MentorTab) => void }) {
  const videos = useMentorVideos();
  const docs = useMyDocuments();
  const plan = MENTOR_PLANS[tier];
  const loading = videos.isLoading || docs.isLoading;
  const failed = videos.isError || docs.isError;
  const v = videos.data ?? [];
  const d = docs.data ?? [];
  const vUse = usage(v.length, plan.items);
  const dUse = usage(d.length, plan.items);
  const visible = v.filter((x) => x.is_published).length + d.filter((x) => x.is_published).length;
  const status = profile?.approval_status;
  const review = approvalCopy(status, profile?.rejected_reason);
  const next = mentorNextStep({ status, hasBio: !!plainBio(profile?.bio), videos: v.length, documents: d.length, tier });
  const recent = [
    ...v.map((x) => ({ id: `v${x.id}`, kind: "Video", icon: "video" as const, title: x.title, live: x.is_published, at: x.created_at, tab: "videos" as const })),
    ...d.map((x) => ({ id: `d${x.id}`, kind: "Document", icon: "resume" as const, title: x.title, live: x.is_published, at: x.created_at, tab: "documents" as const })),
  ].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 5);

  return (
    <>
      <section className="mn-hero">
        <div className="min-w-0">
          <p className="mn-eyebrow">Welcome back</p>
          <h2 className="mn-h1">Hi, <em>{name}</em></h2>
          <p className="mn-lede">{status === "approved" ? "Members in Curaçao learn from what you share here." : review.body}</p>
        </div>
        <BrandArt name="mentorStudio" alt="A mentor guiding two learners at a laptop" className="mn-hero-art" confetti={8} seed={17} eager />
      </section>

      {status !== "approved" && (
        <MentorNote tone={status === "rejected" ? "coral" : undefined} icon={status === "rejected" ? "edit" : "timer"} title={review.title}>{review.body}</MentorNote>
      )}

      {!loading && !failed && (
        <div className="mn-next">
          <div><small>Your next step</small><strong>{next.title}</strong><p>{next.body}</p></div>
          {next.cta && (next.href
            ? <Link to={next.href} className="mn-btn is-onink">{next.cta}</Link>
            : <button type="button" className="mn-btn is-onink" onClick={() => next.tab && onTab(next.tab)}>{next.cta}</button>)}
        </div>
      )}

      {loading ? <MentorLoading rows={2} /> : failed ? (
        <MentorPanel><MentorEmpty icon="refresh" title="We could not load your lessons" action={<button type="button" className="mn-btn is-light" onClick={() => { videos.refetch(); docs.refetch(); }}>Try again</button>}>Check your connection and try again.</MentorEmpty></MentorPanel>
      ) : (
        <>
          <div className="mn-stats">
            <MentorStat tone="lagoon" label="Videos" value={v.length} unit={vUse.of} meter={vUse.share} hint={vUse.full ? "Plan allowance used" : "Open your videos"} onClick={() => onTab("videos")} />
            <MentorStat tone="mango" label="Documents" value={d.length} unit={dUse.of} meter={dUse.share} hint={dUse.full ? "Plan allowance used" : "Open your documents"} onClick={() => onTab("documents")} />
            <MentorStat tone="coral" label="Visible to members" value={visible} hint={`${v.length + d.length - visible} saved as drafts`} />
            <MentorStat tone="blue" label="Plan" value={plan.label} hint={plan.monthly === 0 ? "No monthly fee" : `${xcg(plan.monthly)} a month`} onClick={() => onTab("plan")} />
          </div>

          <MentorPanel title="Latest lessons" description="The newest things you added.">
            {recent.length === 0 ? (
              <MentorEmpty icon="learn" title="Nothing shared yet">{status === "approved" ? "Your first video or handout will show up here." : "Once you are approved, your lessons will show up here."}</MentorEmpty>
            ) : (
              <ul className="mn-list">
                {recent.map((r) => (
                  <li key={r.id} className="mn-row">
                    <span className={`mn-thumb is-doc`}><LansaIcon name={r.icon} size={22} /></span>
                    <div className="mn-row-body">
                      <p className="mn-row-title">{r.title}</p>
                      <div className="mn-row-meta"><span>{r.kind}</span><MentorPill tone={r.live ? "lagoon" : undefined}>{r.live ? "Visible" : "Draft"}</MentorPill></div>
                    </div>
                    <button type="button" className="mn-icon" aria-label={`Open ${r.kind.toLowerCase()}s`} onClick={() => onTab(r.tab)}><LansaIcon name="chevron" size={20} /></button>
                  </li>
                ))}
              </ul>
            )}
          </MentorPanel>
        </>
      )}
    </>
  );
}
