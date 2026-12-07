import { useSearchParams } from "react-router-dom";
import { useOrganization } from "@/contexts/OrganizationContext";
import { EmployerOverviewTab } from "./employer/EmployerOverviewTab";
import { JobManagementTab } from "./employer/JobManagementTab";
import { EmployerAnalyticsTab } from "./employer/EmployerAnalyticsTab";
import { EmployerPageHeader } from "./employer/EmployerPageHeader";
import { resolveEmployerDesktopTab } from "./employer/employerDesktopNav";
import { EmployerSubscriptionPanel } from "@/components/employer/EmployerSubscriptionPanel";

interface BusinessData {
  company_name: string;
  business_size: string;
  role_function: string;
  business_services: string;
}

interface EmployerDashboardTabsProps {
  businessData: BusinessData | null;
  openJobId?: string;
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

/** Desktop employer sections. The side menu picks the section through ?tab=, so there is no second tab strip here. */
export function EmployerDashboardTabs({ businessData, openJobId }: EmployerDashboardTabsProps) {
  const [params] = useSearchParams();
  const { activeOrganization } = useOrganization();
  const tab = resolveEmployerDesktopTab(params);
  if (tab === "jobs") {
    return (
      <div className="ee-fade" key="jobs">
        <EmployerPageHeader eyebrow={activeOrganization?.name} title="Jobs & applications" subtitle="Your open roles and the people who applied to them." />
        <JobManagementTab openJobId={openJobId} />
      </div>
    );
  }
  if (tab === "analytics") {
    return (
      <div className="ee-fade" key="analytics">
        <EmployerPageHeader eyebrow={activeOrganization?.name} title="Hiring insights" subtitle="How your roles, candidate reviews and matches are moving." />
        <EmployerAnalyticsTab />
      </div>
    );
  }
  if (tab === "subscription") {
    return (
      <div className="ee-fade" key="subscription">
        <EmployerPageHeader eyebrow={activeOrganization?.name} title="Plan" subtitle="Choose your commitment. The longer the term, the more you save." />
        <EmployerSubscriptionPanel />
      </div>
    );
  }
  return (
    <div className="ee-fade" key="overview">
      <EmployerPageHeader
        eyebrow={<>Hiring at {activeOrganization?.name}<span className="ew-chip">Beta</span></>}
        title={`${greeting()}.`}
        subtitle="Here is where your hiring stands today."
      />
      <EmployerOverviewTab businessData={businessData} />
    </div>
  );
}
