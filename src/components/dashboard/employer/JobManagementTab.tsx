import { Illustration } from "@/components/common/Illustration";
import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { LansaIcon } from "@/components/common/LansaIcon";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { JobPostingDialog } from "./JobPostingDialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "@/contexts/OrganizationContext";
import { useOrgPermissions } from "@/contexts/OrganizationContext";
import { toast } from "sonner";
import { ApplicationsSheet } from "@/components/employer/ApplicationsSheet";
import { jobPostingService } from "@/services/jobPostingService";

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
  salary_range?: string;
  posted_at: string;
  company_id: string;
  image_url?: string;
}

export function JobManagementTab({ openJobId }: { openJobId?: string }) {
  const [jobListings, setJobListings] = useState<JobListing[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<JobListing | null>(null);
  const { user } = useAuth();
  const { activeOrganization } = useOrganization();
  const { canCreateJobs, canEditJobs, canDeleteJobs } = useOrgPermissions();
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [selectedJobTitle, setSelectedJobTitle] = useState<string>("");
  const [showApplicationsSheet, setShowApplicationsSheet] = useState(false);
  const [filter, setFilter] = useState<"all" | "open" | "closed">("all");
  const [deleting, setDeleting] = useState<JobListing | null>(null);
  /** Applications per job; null until loaded or when the read fails, so an unknown count never shows as 0. */
  const [appCounts, setAppCounts] = useState<Record<string, number> | null>(null);
  const [params, setParams] = useSearchParams();

  // "Post a job" anywhere in the employer area lands here with ?new=1 and opens the create dialog once.
  useEffect(() => {
    if (params.get("new") !== "1") return;
    if (canCreateJobs) { setEditingJob(null); setIsDialogOpen(true); }
    setParams((prev) => { const next = new URLSearchParams(prev); next.delete("new"); return next; }, { replace: true });
  }, [params, canCreateJobs, setParams]);

  const loadJobListings = async () => {
    if (!activeOrganization?.id) return;

    try {
      // ✅ FIXED: Query jobs by organization_id (all team members see org jobs)
      const { data: jobs, error: jobsError } = await supabase
        .from('job_listings_v2')
        .select('*')
        .eq('organization_id', activeOrganization.id)
        .order('posted_at', { ascending: false });

      if (jobsError) {
        console.error('Error fetching job listings:', jobsError);
        toast.error('Failed to load job listings');
      } else {
        setJobListings(jobs || []);
        const { data: apps, error: appsError } = await supabase
          .from('job_applications_v2')
          .select('job_id')
          .eq('organization_id', activeOrganization.id);
        if (appsError) setAppCounts(null);
        else {
          const counts: Record<string, number> = {};
          (apps || []).forEach((a: any) => { counts[a.job_id] = (counts[a.job_id] || 0) + 1; });
          setAppCounts(counts);
        }
      }
    } catch (error) {
      console.error('Error loading job listings:', error);
      toast.error('Failed to load job listings');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadJobListings();
  }, [activeOrganization?.id, user?.id]);

  // Auto-open applications sheet when openJobId is provided (from notification deep-link)
  useEffect(() => {
    if (!openJobId || jobListings.length === 0) return;
    const job = jobListings.find(j => j.id === openJobId);
    if (job) {
      setSelectedJobId(job.id);
      setSelectedJobTitle(job.title);
      setShowApplicationsSheet(true);
    }
  }, [openJobId, jobListings]);

  const handleCreateJob = () => {
    setEditingJob(null);
    setIsDialogOpen(true);
  };

  const handleEditJob = (job: JobListing) => {
    setEditingJob(job);
    setIsDialogOpen(true);
  };

  const handleJobSaved = () => {
    loadJobListings();
    setIsDialogOpen(false);
    setEditingJob(null);
  };

  const toggleJobStatus = async (jobId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('job_listings_v2')
        .update({ is_active: !currentStatus })
        .eq('id', jobId);

      if (error) throw error;

      toast.success(!currentStatus ? 'Job reopened' : 'Job closed');
      loadJobListings();
    } catch (error) {
      console.error('Error updating job status:', error);
      toast.error('Failed to update job status');
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    try {
      const success = await jobPostingService.deleteJobListing(jobId);
      if (success) {
        loadJobListings();
      }
    } catch (error) {
      console.error('Error deleting job:', error);
      toast.error('Failed to delete job');
    }
  };

  if (isLoading) {
    return (
      <div className="grid gap-3" aria-busy="true" aria-label="Loading jobs">
        {[0, 1, 2].map((i) => <div key={i} className="ew-job h-36 animate-pulse bg-muted" />)}
      </div>
    );
  }

  const openCount = jobListings.filter((j) => j.is_active).length;
  const filters: Array<{ id: typeof filter; label: string; count: number }> = [
    { id: "all", label: "All", count: jobListings.length },
    { id: "open", label: "Open", count: openCount },
    { id: "closed", label: "Closed", count: jobListings.length - openCount },
  ];
  const shown = jobListings.filter((j) => filter === "all" || (filter === "open" ? j.is_active : !j.is_active));
  const openApplications = (job: JobListing) => { setSelectedJobId(job.id); setSelectedJobTitle(job.title); setShowApplicationsSheet(true); };

  return (
    <div className="space-y-5">
      {jobListings.length === 0 ? (
        <div className="ee-empty">
          <Illustration name="hiring" size={160} className="mx-auto" />
          <h3>No jobs posted yet</h3>
          <p>Post your first role so people can see the opportunity and apply.</p>
          {canCreateJobs && <Button onClick={handleCreateJob} className="gap-2"><LansaIcon name="plus" size={18} />Post your first job</Button>}
        </div>
      ) : (
        <>
          <div className="ew-filters" role="tablist" aria-label="Filter jobs">
            {filters.map((f) => (
              <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} className="ew-filter" onClick={() => setFilter(f.id)}>
                {f.label}<span>{f.count}</span>
              </button>
            ))}
          </div>
          {shown.length === 0 && <p className="ew-note">No {filter} jobs right now.</p>}
          <div className="grid gap-3">
            {shown.map((job) => {
              const count = appCounts === null ? null : appCounts[job.id] ?? 0;
              return (
                <article key={job.id} className="ew-job">
                  <div className="flex min-w-0 flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-foreground">{job.title}</h3>
                        <span className={`ew-status ${job.is_active ? "is-open" : ""}`}>{job.is_active ? "Open" : "Closed"}</span>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {[job.location, job.job_type ? job.job_type.replace(/_/g, " ") : null, `Posted ${new Date(job.posted_at).toLocaleDateString()}`].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <button type="button" className="ew-apps" onClick={() => openApplications(job)} aria-label={`View applications for ${job.title}`}>
                      <strong>{count === null ? "–" : count}</strong>
                      <span>{count === 1 ? "application" : "applications"}</span>
                    </button>
                  </div>

                  {job.description && <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{job.description}</p>}

                  {Array.isArray(job.skills_required) && job.skills_required.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {job.skills_required.slice(0, 5).map((skill: any, index: number) => (
                        <span key={index} className="ew-skill">{typeof skill === "string" ? skill : skill.name || String(skill)}</span>
                      ))}
                      {job.skills_required.length > 5 && <span className="ew-skill">+{job.skills_required.length - 5} more</span>}
                    </div>
                  )}

                  <div className="ew-job-actions">
                    <Button variant="primary" size="sm" className="gap-2 px-4" onClick={() => openApplications(job)}>
                      <LansaIcon name="connections" size={16} />View applications
                    </Button>
                    {canEditJobs && (
                      <Button variant="outline" size="sm" className="gap-2 px-4" onClick={() => handleEditJob(job)}>
                        <LansaIcon name="edit" size={16} />Edit
                      </Button>
                    )}
                    {canEditJobs && (
                      <Button variant="outline" size="sm" className="px-4" onClick={() => toggleJobStatus(job.id, job.is_active)}>
                        {job.is_active ? "Close job" : "Reopen job"}
                      </Button>
                    )}
                    {canDeleteJobs && (
                      <Button variant="ghost" size="sm" className="ml-auto gap-2 rounded-full px-4 text-destructive hover:text-destructive" onClick={() => setDeleting(job)}>
                        <LansaIcon name="delete" size={16} />Delete
                      </Button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <AlertDialog open={!!deleting} onOpenChange={(o) => { if (!o) setDeleting(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this job?</AlertDialogTitle>
            <AlertDialogDescription>"{deleting?.title}" will be removed for good. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Keep job</AlertDialogCancel>
            <AlertDialogAction className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => { const j = deleting; setDeleting(null); if (j) handleDeleteJob(j.id); }}>Delete job</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <JobPostingDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        onJobSaved={handleJobSaved}
        editingJob={editingJob}
      />

      {selectedJobId && (
        <ApplicationsSheet
          jobId={selectedJobId}
          jobTitle={selectedJobTitle}
          open={showApplicationsSheet}
          onOpenChange={setShowApplicationsSheet}
        />
      )}
    </div>
  );
}