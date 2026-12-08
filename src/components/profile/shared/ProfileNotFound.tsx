
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { ProfileError } from "@/hooks/useSharedProfileData";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useUserState } from "@/contexts/UserStateProvider";
import { getRoleHomePath } from "@/utils/roleRoutes";
import { Globe, Lock, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { IllustratedEmpty } from "@/components/common/Illustration";
import { PublicProfileBar } from "./SharedProfileContainer";

interface ProfileNotFoundProps {
  errorType?: ProfileError;
  isOwnProfile?: boolean;
  userId?: string;
  shareUrl?: string;
}

export function ProfileNotFound({ errorType, isOwnProfile, userId, shareUrl }: ProfileNotFoundProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { userType, isAdmin } = useUserState();
  const homePath = getRoleHomePath({ userType, isAdmin });
  const [isPublishing, setIsPublishing] = useState(false);

  const handleMakePublic = async () => {
    if (!userId) return;
    setIsPublishing(true);
    try {
      const { error } = await supabase
        .from('user_profiles')
        .update({ is_public: true })
        .eq('user_id', userId);

      if (error) throw error;

      toast.success("Your profile is now public!");
      // Small delay so the DB trigger can populate user_profiles_public
      setTimeout(() => {
        if (shareUrl) {
          navigate(shareUrl, { replace: true });
        } else {
          navigate(userType === 'job_seeker' ? '/profile' : homePath);
        }
      }, 800);
    } catch (err) {
      toast.error("Could not update profile. Please try again.");
      setIsPublishing(false);
    }
  };

  // Logged-in user viewing their own private profile
  if (isOwnProfile) {
    return (
      <div className="seeker-theme pp-page">
        <PublicProfileBar />
        <main className="pp-state">
          <span className="pp-state-icon"><Lock size={26} aria-hidden="true" /></span>
          <h1>Your profile is private</h1>
          <p>Make it public so employers and connections can open your shared profile link.</p>
          <div className="pp-actions">
            <Button onClick={handleMakePublic} disabled={isPublishing}><Globe size={16} />{isPublishing ? "Publishing…" : "Make profile public"}</Button>
            <Button variant="pill-white" onClick={() => navigate(homePath)}><ArrowLeft size={16} />Back to dashboard</Button>
          </div>
        </main>
      </div>
    );
  }

  const getMessage = () => {
    if (errorType === 'permission_denied') {
      return "This profile is private or not available for public viewing.";
    }
    if (errorType === 'network_error') {
      return "Unable to load this profile. Please check your connection and try again.";
    }
    return "This profile doesn't exist or hasn't been made public yet.";
  };

  return (
    <div className="seeker-theme pp-page">
      <PublicProfileBar />
      <main className="pp-state">
        <IllustratedEmpty
          art="lost"
          title={errorType === 'network_error' ? "We could not load this profile" : "Profile not found"}
          body={getMessage()}
          action={<Button onClick={() => navigate(user ? homePath : "/auth")}>{user ? "Back to dashboard" : "Go to sign in"}</Button>}
        />
      </main>
    </div>
  );
}
