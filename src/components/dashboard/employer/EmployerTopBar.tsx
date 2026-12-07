import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { LansaIcon } from "@/components/common/LansaIcon";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { OrganizationSwitcher } from "@/components/organization/OrganizationSwitcher";
import { AnnouncementBanner } from "@/components/common/AnnouncementBanner";
import { useOrgPermissions } from "@/hooks/useOrgPermissions";

/** Slim utility bar beside the employer menu: company switcher, the one global "Post a job" action, alerts and language. */
export function EmployerTopBar() {
  const navigate = useNavigate();
  const { canCreateJobs } = useOrgPermissions();
  return (
    <div className="employer-theme er-top">
      <AnnouncementBanner />
      <div className="er-top-row">
        <div className="min-w-0"><OrganizationSwitcher /></div>
        <div className="flex items-center gap-2">
          {canCreateJobs && (
            <Button variant="primary" size="sm" className="gap-2 px-4" onClick={() => navigate("/employer-dashboard?tab=jobs&new=1")}>
              <LansaIcon name="plus" size={16} />Post a job
            </Button>
          )}
          <NotificationBell />
          <LanguageSwitcher />
        </div>
      </div>
    </div>
  );
}
