import { useAuth } from "@/contexts/AuthContext";
import { useUserState } from "@/contexts/UserStateProvider";
import { Navigate } from "react-router-dom";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { CandidateBrowseTab } from "@/components/dashboard/employer/CandidateBrowseTab";
import { LoadingSpinner } from "@/components/loading";
import { useIsMobile } from "@/hooks/use-mobile";
import { getRoleHomePath } from "@/utils/roleRoutes";

export default function BrowseCandidates() {
  const { user } = useAuth();
  const { userType, loading: userTypeLoading } = useUserState();
  const isMobile = useIsMobile();

  // Redirect non-employers
  if (!userTypeLoading && userType !== 'employer') {
    return <Navigate to={getRoleHomePath({ userType })} replace />;
  }

  if (!user || userTypeLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  // Mobile view
  if (isMobile) {
    return <Navigate to="/employer-dashboard?tab=discover" replace />;
  }

  // Desktop view: same employer menu as every other screen, with the split-panel browser inside.
  return (
    <div className="employer-theme">
      <DashboardLayout userName={user.displayName || "Employer"} email={user.email || ""}>
        <div className="ew-page">
          <CandidateBrowseTab />
        </div>
      </DashboardLayout>
    </div>
  );
}
