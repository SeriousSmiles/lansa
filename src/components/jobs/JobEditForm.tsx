import { useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { LansaIcon } from "@/components/common/LansaIcon";
import { jobPostingService, type JobListing } from "@/services/jobPostingService";
import { JOB_CATEGORIES, JOB_TYPES, buildJobPatch, toEditForm, validateJobEdit, type EditableJob } from "./jobEditModel";

interface Props {
  job: EditableJob;
  organizationId: string;
  canEdit: boolean;
  onSaved: (job: JobListing) => void;
  onCancel: () => void;
}

/** Focused edit of an existing vacancy; creating stays in JobPostingWizard. */
export function JobEditForm({ job, organizationId, canEdit, onSaved, onCancel }: Props) {
  const [f, setF] = useState(() => toEditForm(job));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [skill, setSkill] = useState("");
  const lock = useRef(false);
  const patch = useMemo(() => buildJobPatch(job, f), [job, f]);
  const dirty = Object.keys(patch).length > 0;
  const categories = f.category && !JOB_CATEGORIES.includes(f.category) ? [f.category, ...JOB_CATEGORIES] : JOB_CATEGORIES;
  const otherOrg = typeof job.organization_id === "string" && job.organization_id !== organizationId;
  const readOnly = !canEdit || otherOrg;

  const save = async () => {
    if (lock.current || readOnly) return;
    const e = validateJobEdit(f);
    setErrors(e);
    if (Object.keys(e).length) return;
    if (!dirty) { onCancel(); return; }
    lock.current = true; setSaving(true); setSaveError(null);
    try {
      const updated = await jobPostingService.saveJobEdits(job.id, organizationId, patch as Partial<JobListing>);
      onSaved(updated);
    } catch (err: any) {
      setSaveError(`${err?.message || "Your changes weren't saved."} Your edits are still here, try again.`);
    } finally {
      lock.current = false; setSaving(false);
    }
  };

  const set = (k: keyof typeof f, v: any) => setF((x) => ({ ...x, [k]: v }));
  const addSkill = () => {
    const s = skill.trim();
    if (s && !f.skills.some((x) => x.toLowerCase() === s.toLowerCase())) set("skills", [...f.skills, s]);
    setSkill("");
  };
  const err = (k: string) => errors[k] ? <p id={`je-${k}-err`} role="alert" className="jw-error">{errors[k]}</p> : null;

  if (readOnly) {
    return (
      <div className="jw-edit flex flex-col gap-4 p-1">
        <p role="alert" className="text-sm">{otherOrg ? "This job belongs to another company, so it can't be edited here." : "Your role can view this job but not edit it."}</p>
        <button type="button" className="jw-btn jw-btn-ghost self-start" onClick={onCancel}>Close</button>
      </div>
    );
  }

  return (
    <form className="jw-edit" noValidate onSubmit={(e) => { e.preventDefault(); save(); }} aria-busy={saving}>
      <div className="jw-field">
        <label htmlFor="je-title" className="jw-label">Job title</label>
        <input id="je-title" className="jw-input" value={f.title} maxLength={150} aria-invalid={!!errors.title} onChange={(e) => set("title", e.target.value)} disabled={saving} />
        {err("title")}
      </div>
      <div className="jw-field" role="group" aria-labelledby="je-cat-label">
        <p className="jw-label" id="je-cat-label">Category</p>
        <div className="jw-choices">
          {categories.map((c) => <button key={c} type="button" className="jw-choice" aria-pressed={f.category === c} onClick={() => set("category", c)} disabled={saving}>{c}</button>)}
        </div>
        {err("category")}
      </div>
      <div className="jw-field" role="group" aria-labelledby="je-type-label">
        <p className="jw-label" id="je-type-label">Job type</p>
        <div className="jw-choices">
          {JOB_TYPES.map(([v, l]) => <button key={v} type="button" className="jw-choice" aria-pressed={f.job_type === v} onClick={() => set("job_type", v)} disabled={saving}>{l}</button>)}
        </div>
        {err("job_type")}
      </div>
      <div className="jw-edit-two">
        <div className="jw-field">
          <label htmlFor="je-loc" className="jw-label">Location</label>
          <input id="je-loc" className="jw-input" value={f.location} aria-invalid={!!errors.location} onChange={(e) => set("location", e.target.value)} disabled={saving} />
          {err("location")}
        </div>
        <div className="jw-field">
          <label htmlFor="je-sal" className="jw-label">Pay<span>Optional</span></label>
          <input id="je-sal" className="jw-input" placeholder="XCG 1500 - 2000" value={f.salary_range} onChange={(e) => set("salary_range", e.target.value)} disabled={saving} />
        </div>
      </div>
      <label className="jw-check">
        <input type="checkbox" checked={f.is_remote} onChange={(e) => set("is_remote", e.target.checked)} disabled={saving} />
        <span><strong>Remote work possible</strong><span>Candidates can do this job from home some or all of the time.</span></span>
      </label>
      <div className="jw-field">
        <label htmlFor="je-desc" className="jw-label">Description</label>
        <textarea id="je-desc" className="jw-input jw-textarea" value={f.description} aria-invalid={!!errors.description} onChange={(e) => set("description", e.target.value)} disabled={saving} />
        {err("description")}
      </div>
      <div className="jw-field">
        <label htmlFor="je-skill" className="jw-label">Skills</label>
        <div className="jw-tag-row">
          <input id="je-skill" className="jw-input" value={skill} placeholder="Add a skill" onChange={(e) => setSkill(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSkill(); } }} disabled={saving} />
          <button type="button" className="jw-add" onClick={addSkill} disabled={saving || !skill.trim()}><LansaIcon name="plus" size={18} />Add</button>
        </div>
        {f.skills.length > 0 && (
          <ul className="jw-tags" aria-label="Skills">
            {f.skills.map((s) => (
              <li key={s}><span>{s}</span><button type="button" aria-label={`Remove ${s}`} onClick={() => set("skills", f.skills.filter((x) => x !== s))} disabled={saving}><LansaIcon name="close" size={13} strokeWidth={2.6} /></button></li>
            ))}
          </ul>
        )}
        {err("skills")}
      </div>
      <div className="jw-edit-foot">
        {saveError && <p role="alert" className="jw-foot-error">{saveError}</p>}
        <button type="button" className="jw-btn jw-btn-ghost" onClick={onCancel} disabled={saving}>Cancel</button>
        <p className="jw-foot-note">{dirty ? "You have unsaved changes" : "No changes yet"}</p>
        <button type="submit" className="jw-btn jw-btn-primary" disabled={saving || !dirty}>
          {saving && <Loader2 size={16} className="animate-spin" />}{saving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
