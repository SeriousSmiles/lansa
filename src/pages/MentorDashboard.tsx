import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { SEOHead } from "@/components/SEOHead";
import { useMentorProfile } from "@/hooks/useMentorProfile";
import { useMentorSubscription } from "@/hooks/useMentorSubscription";
import { mentorTabFromParam, type MentorTab } from "@/lib/mentor/mentorModel";
import { MentorShell } from "@/components/mentor/MentorShell";
import { MentorHome } from "@/components/mentor/MentorHome";
import { MentorVideoList } from "@/components/mentor/MentorVideoList";
import { MentorDocumentList } from "@/components/mentor/MentorDocumentList";
import { MentorProfileForm } from "@/components/mentor/MentorProfileForm";
import { MentorSubscriptionPanel } from "@/components/mentor/MentorSubscriptionPanel";
import { MentorEmpty, MentorLoading, MentorPanel } from "@/components/mentor/mentorUi";

export default function MentorDashboard() {
  const { user } = useAuth();
  const profileQuery = useMentorProfile();
  const subQuery = useMentorSubscription();
  const [params, setParams] = useSearchParams();
  const tab = mentorTabFromParam(params.get("tab"));
  const upgrade = params.get("upgrade");

  const onTab = useCallback((t: MentorTab) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (t === "home") next.delete("tab"); else next.set("tab", t);
      next.delete("upgrade");
      return next;
    });
    window.scrollTo({ top: 0 });
  }, [setParams]);
  const clearUpgrade = useCallback(() => {
    setParams((prev) => { const next = new URLSearchParams(prev); next.delete("upgrade"); return next; }, { replace: true });
  }, [setParams]);

  const profile = profileQuery.data;
  const tier = subQuery.data?.tier || "free";
  const name = profile?.display_name || user?.email?.split("@")[0] || "Mentor";
  const approved = profile?.approval_status === "approved";
  const loading = profileQuery.isLoading || subQuery.isLoading;
  const failed = profileQuery.isError || subQuery.isError;

  let body: JSX.Element;
  if (loading) body = <MentorLoading rows={3} />;
  else if (failed) body = (
    <MentorPanel><MentorEmpty icon="refresh" title="We could not load your studio" action={<button type="button" className="mn-btn is-light" onClick={() => { profileQuery.refetch(); subQuery.refetch(); }}>Try again</button>}>Check your connection and try again.</MentorEmpty></MentorPanel>
  );
  else if (tab === "videos") body = <MentorVideoList tier={tier} approved={approved} onTab={onTab} />;
  else if (tab === "documents") body = <MentorDocumentList tier={tier} approved={approved} onTab={onTab} />;
  else if (tab === "profile") body = profile
    ? <MentorProfileForm profile={profile} tier={tier} onTab={onTab} />
    : <MentorPanel><MentorEmpty icon="profile" title="Your mentor profile is missing">Please contact the LANSA team so we can set it up again.</MentorEmpty></MentorPanel>;
  else if (tab === "plan") body = <MentorSubscriptionPanel currentTier={tier} upgrade={upgrade} onUpgradeHandled={clearUpgrade} />;
  else body = <MentorHome profile={profile} tier={tier} name={name} onTab={onTab} />;

  return (
    <>
      <SEOHead title="Mentor studio | Lansa" description="Manage your mentor profile, videos, documents and plan on Lansa." />
      <MentorShell tab={tab} onTab={onTab} name={name} image={profile?.profile_image} mentorType={profile?.mentor_type} tier={tier} status={profile?.approval_status}>
        {body}
      </MentorShell>
    </>
  );
}
