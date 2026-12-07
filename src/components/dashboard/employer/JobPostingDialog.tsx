import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "@/contexts/OrganizationContext";
import { JobPostingWizard } from "@/components/jobs/JobPostingWizard";
import { JobEditForm } from "@/components/jobs/JobEditForm";
import { useOrgPermissions } from "@/hooks/useOrgPermissions";

interface JobListing {
  id: string;
  title: string;
  description: string;
  location: string;
  is_active: boolean;
  skills_required?: any;
  target_user_types?: any;
  category?: string;
  job_type?: string;
  is_remote?: boolean;
  salary_range?: string;
  expires_at?: string;
  posted_at: string;
  company_id: string;
  image_url?: string;
}

interface JobPostingDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onJobSaved: () => void;
  editingJob?: JobListing | null;
}

/** Frame for the create wizard: wide, fixed height, the wizard scrolls inside it. */
export const JOB_WIZARD_DIALOG_CLASS = "jw-dialog flex flex-col gap-0 p-0 overflow-hidden border-0 w-[calc(100vw-32px)] max-w-[1080px] h-[calc(100dvh-32px)] max-h-[780px] rounded-[28px] sm:rounded-[28px]";

/** Same frame for editing: narrower, as tall as its content up to the screen. */
export const JOB_EDIT_DIALOG_CLASS = "jw-dialog flex flex-col gap-0 p-0 overflow-hidden border-0 w-[calc(100vw-32px)] max-w-[760px] max-h-[calc(100dvh-32px)] rounded-[28px] sm:rounded-[28px]";

export function JobWizardDialogHeader({ companyName, title = "Post a job", description = "Five short steps to publish a vacancy on LANSA." }: { companyName?: string | null; title?: string; description?: string }) {
  return (
    <DialogHeader className="jw-dialog-head employer-theme">
      <p className="jw-dialog-eyebrow">{companyName ? `Hiring at ${companyName}` : "New vacancy"}</p>
      <DialogTitle className="jw-dialog-title">{title}</DialogTitle>
      <DialogDescription className="sr-only">{description}</DialogDescription>
    </DialogHeader>
  );
}

export function JobPostingDialog({ isOpen, onClose, onJobSaved, editingJob }: JobPostingDialogProps) {
  const { user } = useAuth();
  const { activeOrganization } = useOrganization();
  const { canEditJobs } = useOrgPermissions();

  if (!user?.id || !activeOrganization?.id) {
    return null;
  }

  if (!editingJob) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className={JOB_WIZARD_DIALOG_CLASS} onInteractOutside={(e) => e.preventDefault()} onOpenAutoFocus={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).focus(); }}>
          <JobWizardDialogHeader companyName={activeOrganization.name} />
          <JobPostingWizard
            userId={user.id}
            organizationId={activeOrganization.id}
            company={{ name: activeOrganization.name, logoUrl: activeOrganization.logo_url }}
            onComplete={() => { onJobSaved(); onClose(); }}
            onCancel={onClose}
            variant="desktop"
          />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className={JOB_EDIT_DIALOG_CLASS} onOpenAutoFocus={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).focus(); }}>
        <JobWizardDialogHeader companyName={activeOrganization.name} title="Edit job" description={`Change the details of ${editingJob.title}`} />
        <div className="jw-edit-scroll employer-theme">
          <JobEditForm
            key={editingJob.id}
            job={editingJob as any}
            organizationId={activeOrganization.id}
            canEdit={canEditJobs}
            onSaved={() => { onJobSaved(); onClose(); }}
            onCancel={onClose}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
