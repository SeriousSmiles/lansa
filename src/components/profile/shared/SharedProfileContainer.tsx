import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { fetchCertPasses } from "@/services/certSealService";
import { extractSharedUserId, type SharedProfileData } from "@/hooks/useSharedProfileData";
import { ProfileDocument, type ProfileDocumentData } from "./ProfileDocument";
import lansaIcon from "@/assets/lansa-icon-brand.svg";

/** Top bar shared by the public profile and its loading / not-found states. */
export function PublicProfileBar() {
  return (
    <header className="pp-bar">
      <div className="pp-wrap">
        <Link to="/" className="pp-brand"><img src={lansaIcon} alt="" width={28} height={28} /><span>LANSA</span></Link>
        <nav aria-label="Account">
          <Button asChild variant="ghost" size="sm" className="rounded-full font-urbanist font-bold"><Link to="/login">Sign in</Link></Button>
          <Button asChild size="sm" className="px-5"><Link to="/signup">Join LANSA</Link></Button>
        </nav>
      </div>
    </header>
  );
}

/** Public, read-only profile at /profile/share/:id. Shows only what the member chose to publish. */
export function SharedProfileContainer({ profileData: p, urlParam }: { profileData: SharedProfileData; urlParam: string | undefined }) {
  const userId = extractSharedUserId(urlParam);
  // One badge per passed LANSA exam; people without a certification get none.
  const { data: passes = [] } = useQuery({ queryKey: ["public-cert-passes", userId], queryFn: () => fetchCertPasses(userId!), enabled: !!userId, staleTime: 5 * 60_000 });
  const doc: ProfileDocumentData = {
    name: p.userName, title: p.userTitle || p.role, location: p.location, photo: p.profileImage, email: p.userEmail, phone: p.phoneNumber, about: p.aboutText,
    experiences: p.experiences, education: p.educationItems,
    achievements: p.achievements.map((a: any) => ({ id: a.id, title: a.title, description: a.description, organization: a.organization, date: a.date_achieved ?? a.dateAchieved, featured: a.is_featured ?? a.isFeatured })),
    credentials: p.certifications, skills: p.userSkills, languages: p.languages, goal: p.professionalGoal, workingOn: p.biggestChallenge,
  };

  return (
    <div className="seeker-theme pp-page">
      <PublicProfileBar />
      <main className="pp-wrap">
        <ProfileDocument data={doc} passes={passes} shareUrl={`https://lansa.online/profile/share/${urlParam ?? ""}`} />
      </main>

      <footer className="pp-footer">
        <div className="pp-wrap">
          <div>
            <h2><span>Your work deserves</span> <strong>a profile like this.</strong></h2>
            <p>Build yours on LANSA, earn certification badges and get found by employers in Curaçao.</p>
          </div>
          <Button asChild variant="pill-white" size="lg"><Link to="/signup">Create your profile</Link></Button>
        </div>
        <p className="pp-legal">© {new Date().getFullYear()} Lansa N.V.</p>
      </footer>
    </div>
  );
}
