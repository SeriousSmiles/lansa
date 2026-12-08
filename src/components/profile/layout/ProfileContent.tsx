import { ProfileSidebar } from "../ProfileSidebar";
import { AboutSection } from "../AboutSection";
import { ExperienceSection } from "../ExperienceSection";
import { AchievementsSection } from "../AchievementsSection";
import { EducationSection } from "../EducationSection";
import { ProfileDataReturn } from "@/hooks/useProfileData";
import { ProfileCompletionCard } from "@/components/profile/ProfileCompletionCard";
import { ProfileEditHero } from "../native/ProfileEditHero";
import { useCompactSeeker } from "@/hooks/useCompactSeeker";

/** One accent for every editor, so the edit page matches the public profile instead of member-chosen colours. */
const ACCENT = "#191f71";

/**
 * The profile editor in the public profile's shape (`.pe` + `.pp-*`): editable hero, then the sections
 * beside the lists. The same tree serves the phone layout and the desktop portal page.
 */
export function ProfileContent({ profile }: { profile: ProfileDataReturn }) {
  const compact = useCompactSeeker();
  return (
    <div className="pe">
      <ProfileEditHero profile={profile} userId={profile.user?.id} />

      <div className="pp-body pe-body">
        <div className="pp-main pe-sections">
          {/* The phone layout already shows the next missing step above the editors. */}
          {!compact && <ProfileCompletionCard />}

          <div className="content-section" data-completion-step="about_text">
            <AboutSection
              role={profile.role}
              goal={profile.goal}
              blocker={profile.blocker}
              aboutText={profile.aboutText}
              onUpdate={profile.updateUserAnswer}
              onUpdateAbout={profile.updateAboutText}
              onUpdateBiggestChallenge={profile.updateBiggestChallenge}
              themeColor={ACCENT}
              highlightColor={ACCENT}
              userId={profile.user?.id}
            />
          </div>

          <div className="content-section" data-completion-step="experiences">
            <ExperienceSection
              experiences={profile.experiences}
              onAddExperience={profile.addExperience}
              onEditExperience={profile.editExperience}
              onRemoveExperience={profile.removeExperience}
              themeColor={ACCENT}
              highlightColor={ACCENT}
            />
          </div>

          <div className="content-section" data-completion-step="education">
            <EducationSection
              education={profile.educationItems}
              onAddEducation={profile.addEducation}
              onEditEducation={profile.editEducation}
              onRemoveEducation={profile.removeEducation}
              themeColor={ACCENT}
              highlightColor={ACCENT}
            />
          </div>

          <div className="content-section">
            <AchievementsSection
              achievements={profile.userAchievements}
              onAddAchievement={profile.addAchievement}
              onEditAchievement={profile.editAchievement}
              onRemoveAchievement={profile.removeAchievement}
              themeColor={ACCENT}
              highlightColor={ACCENT}
            />
          </div>
        </div>

        <aside className="pp-aside" data-completion-step="skills languages">
          <ProfileSidebar
            userName={profile.userName}
            role={profile.role}
            email={profile.userEmail || profile.user?.email || ""}
            title={profile.userTitle}
            skills={profile.userSkills}
            languages={profile.userLanguages}
            certifications={profile.userCertifications}
            goal={profile.goal}
            highlightColor={ACCENT}
            professionalGoal={profile.professionalGoal}
            onUpdate={profile.updateUserAnswer}
            onUpdateProfessionalGoal={profile.updateProfessionalGoal}
            onAddSkill={profile.addSkill}
            onRemoveSkill={profile.removeSkill}
            onAddLanguage={profile.addLanguage}
            onEditLanguage={profile.editLanguage}
            onRemoveLanguage={profile.removeLanguage}
            onAddCertification={profile.addCertification}
            onEditCertification={profile.editCertification}
            onRemoveCertification={profile.removeCertification}
            userId={profile.user?.id}
          />
        </aside>
      </div>
    </div>
  );
}
