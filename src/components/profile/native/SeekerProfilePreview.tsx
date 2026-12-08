import { EyeOff } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { fetchCertPasses } from "@/services/certSealService";
import type { ProfileDataReturn } from "@/hooks/profile/profileTypes";
import { ProfileDocument, type ProfileDocumentData } from "../shared/ProfileDocument";
import { ProofOfWork } from "./ProofOfWork";
import type { ProofItem } from "./profileProofModel";
import type { VisibilityState } from "./ProfileVisibilityGroup";

/** The owner's preview: the same ProfileDocument visitors get on the public page, fed from the editor's saved data. */
export function SeekerProfilePreview({ profile, proof, visibility, userId }: { profile: ProfileDataReturn; proof: ProofItem[]; visibility: VisibilityState | null; userId?: string }) {
  const { data: passes = [] } = useQuery({ queryKey: ["public-cert-passes", userId], queryFn: () => fetchCertPasses(userId!), enabled: !!userId, staleTime: 5 * 60_000 });
  const hidden = visibility && !visibility.visibleToEmployers && !visibility.isPublic;
  const doc: ProfileDocumentData = {
    name: profile.userName || "Your name", title: profile.userTitle || profile.role, location: profile.location, photo: profile.profileImage,
    email: profile.userEmail || profile.user?.email, phone: profile.phoneNumber, about: profile.aboutText,
    experiences: profile.experiences, education: profile.educationItems,
    achievements: profile.userAchievements.map((a) => ({ id: a.id, title: a.title, description: a.description, organization: a.organization, date: a.dateAchieved, featured: a.isFeatured })),
    credentials: profile.userCertifications, skills: profile.userSkills, languages: profile.userLanguages, goal: profile.professionalGoal, workingOn: profile.biggestChallenge,
  };
  return (
    <div className="pp-embed ee-fade" aria-label="Profile preview">
      {visibility && (
        <p className={`pp-embed-note ${hidden ? "is-hidden" : ""}`} role="status">
          {hidden ? <><EyeOff size={15} className="inline mr-1.5 -mt-0.5" />Only you can see this. Employer discovery and your share link are off.</>
            : `Visible ${[visibility.visibleToEmployers && "to employers (when certified and verified)", visibility.isPublic && "through your share link"].filter(Boolean).join(" and ")}.`}
        </p>
      )}
      <ProfileDocument data={doc} passes={passes} shareUrl={visibility?.isPublic && userId ? `https://lansa.online/profile/share/${userId}` : undefined}
        emptyNote={<div className="ee-empty mt-2"><h3>Nothing to preview yet</h3><p>Add an about, experience or skills in Edit to see how employers will read your profile.</p></div>} />
      {proof.length > 0 && <ProofOfWork items={proof} />}
    </div>
  );
}
