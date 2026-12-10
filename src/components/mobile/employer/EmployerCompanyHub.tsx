import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Building2, CalendarDays, Check, CreditCard, HelpCircle, LogOut, Mail, UserPlus, Users } from "lucide-react";
import { useOrganization } from "@/contexts/OrganizationContext";
import { useOrgPermissions } from "@/hooks/useOrgPermissions";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { LansaIcon } from "@/components/common/LansaIcon";
import { AdminAccessButton } from "@/components/common/AdminAccessButton";
import { EmployerGroup, EmployerHeader, EmployerRow } from "./employerUi";

export type CompanySection = "general" | "members" | "invitations" | "requests";

/** Company identity, organization switching, team settings and account controls under the caller's real permissions. */
export function EmployerCompanyHub({ onOpenSection, onBack, title = "Company" }: { onOpenSection: (s: CompanySection) => void; onBack?: () => void; title?: string }) {
  const navigate = useNavigate();
  const { activeOrganization, organizations, switchOrganization } = useOrganization();
  const { canManageOrgSettings, canInviteMembers, canManageBilling, currentRole } = useOrgPermissions();
  const [switching, setSwitching] = useState<string | null>(null);
  const org = activeOrganization;
  const viewOnly = (allowed: boolean) => (allowed ? undefined : "View only");

  const switchTo = async (id: string) => {
    if (id === org?.id) return;
    setSwitching(id);
    try { await switchOrganization(id); } catch { toast.error("Couldn't switch company. Try again."); } finally { setSwitching(null); }
  };

  const signOut = async () => {
    try { await supabase.auth.signOut(); navigate("/login"); } catch { toast.error("Couldn't sign out. Try again."); }
  };

  return (
    <div className="ee-screen">
      <EmployerHeader title={title} onBack={onBack} />
      <div className="ee-body ee-fade">
        <div className="ee-identity">
          <div className="ee-logo">{org?.logo_url ? <img src={org.logo_url} alt="" /> : (org?.name || "C").charAt(0).toUpperCase()}</div>
          <h2>{org?.name || "Your company"}</h2>
          {(org?.industry || org?.size_range) && <p className="text-sm text-muted-foreground">{[org?.industry, org?.size_range && `${org.size_range} people`].filter(Boolean).join(" · ")}</p>}
          {currentRole && <span className="ee-role-pill">Your role: {currentRole}</span>}
          {canManageOrgSettings && <button type="button" className="ee-secondary mt-1" onClick={() => onOpenSection("general")}>Edit company profile</button>}
        </div>

        {organizations.length > 1 && (
          <EmployerGroup label="Your companies">
            {organizations.map((m: any) => {
              const selected = m.organization_id === org?.id;
              return (
                <button key={m.organization_id} type="button" className="ee-row" aria-pressed={selected} onClick={() => switchTo(m.organization_id)} disabled={!!switching}>
                  <span className="ee-row-icon"><LansaIcon name="company" size={20} /></span>
                  <span className="ee-row-text"><span className="ee-row-label">{m.organizations?.name || "Company"}</span><span className="ee-row-detail capitalize">{m.role}</span></span>
                  <span className="ee-row-trail">{selected ? <Check size={20} className="text-primary" aria-label="Current company" /> : switching === m.organization_id ? "Switching…" : null}</span>
                </button>
              );
            })}
          </EmployerGroup>
        )}

        <EmployerGroup label="Team & settings">
          <EmployerRow glyph="company" label="Company details" detail={viewOnly(canManageOrgSettings)} onClick={() => onOpenSection("general")} />
          <EmployerRow glyph="connections" label="Members" onClick={() => onOpenSection("members")} />
          <EmployerRow glyph="mail" label="Invitations" detail={viewOnly(canInviteMembers)} onClick={() => onOpenSection("invitations")} />
          <EmployerRow glyph="teamAdd" label="Join requests" detail={viewOnly(canInviteMembers)} onClick={() => onOpenSection("requests")} />
          {canManageBilling && <EmployerRow glyph="billing" label="Plan & pricing" onClick={() => navigate("/pricing")} />}
        </EmployerGroup>

        <EmployerGroup label="Events & network">
          <EmployerRow glyph="events" label="Find events" detail="Your passes & open events" onClick={() => navigate("/events")} />
          <EmployerRow glyph="connections" label="My connections" detail="People you met at events" onClick={() => navigate("/connections")} />
          <EmployerRow glyph="plus" label="Organize events" detail="Pages, guests & check-in" onClick={() => navigate("/organizer/events")} />
        </EmployerGroup>

        <EmployerGroup label="Account">
          <AdminAccessButton className="w-full h-12 justify-start gap-3 px-4" />
          <EmployerRow glyph="bell" label="Notifications" onClick={() => navigate("/notifications")} />
          <EmployerRow glyph="help" label="Help" onClick={() => navigate("/help")} />
          <EmployerRow glyph="logout" label="Sign out" danger onClick={signOut} />
        </EmployerGroup>
      </div>
    </div>
  );
}
