import { EmployerWorkspace } from "../EmployerWorkspace";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Building2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "@/contexts/OrganizationContext";
import { useOrgPermissions } from "@/hooks/useOrgPermissions";
import { supabase } from "@/integrations/supabase/client";

interface BusinessData {
  company_name: string;
  business_size: string;
  role_function: string;
  business_services: string;
}

interface EmployerOverviewTabProps {
  businessData: BusinessData | null;
}

interface EmployerStats {
  activeJobs: number;
  totalApplications: number;
  candidatesViewed: number;
}

export function EmployerOverviewTab({ businessData: _businessData }: EmployerOverviewTabProps) {
  const [stats, setStats] = useState<EmployerStats>({
    activeJobs: 0,
    totalApplications: 0,
    candidatesViewed: 0
  });
  const [userRole, setUserRole] = useState<string>('member');
  const [loaded, setLoaded] = useState(false);
  const { user } = useAuth();
  const { activeOrganization } = useOrganization();
  const { canManageOrgSettings } = useOrgPermissions();
  const navigate = useNavigate();

  useEffect(() => {
    async function loadStats() {
      if (!activeOrganization?.id || !user?.id) return;

      try {
        const { data: membership } = await supabase
          .from('organization_memberships')
          .select('role')
          .eq('organization_id', activeOrganization.id)
          .eq('user_id', user.id)
          .eq('is_active', true)
          .single();
        
        if (membership?.role) {
          setUserRole(membership.role);
        }

        const [
          { count: jobCount },
          { count: swipeCount },
          { count: appCount },
        ] = await Promise.all([
          supabase
            .from('job_listings_v2')
            .select('*', { count: 'exact', head: true })
            .eq('organization_id', activeOrganization.id)
            .eq('is_active', true),
          supabase
            .from('swipes')
            .select('*', { count: 'exact', head: true })
            .eq('swiper_user_id', user.id),
          supabase
            .from('job_applications_v2')
            .select('*', { count: 'exact', head: true })
            .eq('organization_id', activeOrganization.id),
        ]);

        setStats({
          activeJobs: jobCount || 0,
          totalApplications: appCount || 0,
          candidatesViewed: swipeCount || 0
        });
        setLoaded(true);
      } catch (error) {
        console.error('Error loading employer stats:', error);
      }
    }

    loadStats();
  }, [activeOrganization?.id, user?.id]);

  const go = (path: string) => navigate(path);

  return (
    <EmployerWorkspace
      stats={stats}
      loading={!loaded}
      onPostJob={() => go("/employer-dashboard?tab=jobs&new=1")}
      onManageJobs={() => go("/employer-dashboard?tab=jobs")}
      onBrowseCandidates={() => go("/browse-candidates")}
      onViewAnalytics={() => go("/employer-dashboard?tab=analytics")}
      onViewPlan={() => go("/employer-dashboard?tab=subscription")}
      onSettings={canManageOrgSettings ? () => go("/organization/settings") : undefined}
      onOpen={go}
    >
      <section>
        <h2 className="ew-section">Your team</h2>
        <div className="ee-group flex min-w-0 items-center gap-3 p-4">
          <Avatar className="h-12 w-12 shrink-0 rounded-2xl"><AvatarImage src={activeOrganization?.logo_url || undefined} alt={activeOrganization?.name || "Organization"} className="object-cover" /><AvatarFallback className="rounded-2xl bg-accent text-primary"><Building2 className="h-5 w-5" /></AvatarFallback></Avatar>
          <div className="min-w-0 flex-1"><p className="font-bold break-words">{activeOrganization?.name}</p><p className="mt-1 text-xs text-muted-foreground">{[activeOrganization?.industry, activeOrganization?.size_range].filter(Boolean).join(" · ")}</p></div>
          <span className="ew-chip capitalize">{userRole}</span>
        </div>
      </section>
    </EmployerWorkspace>
  );
}
