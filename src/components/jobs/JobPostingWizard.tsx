import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { LansaIcon, type LansaIconName } from "@/components/common/LansaIcon";
import { jobPostingService, type JobFormData } from "@/services/jobPostingService";
import { toast } from "sonner";
import {
  AUDIENCES, MAX_PHOTO_BYTES, WIZARD_CATEGORIES, WIZARD_CURRENCIES, WIZARD_EXPERIENCE, WIZARD_JOB_TYPES, WIZARD_STEPS, WIZARD_WORK_TYPES,
  addEntry, draftKey, emptyJobForm, firstIncompleteStep, fromDraft, isStepComplete, payLabel, stepErrors, toDraft, type WizardStepId,
} from "./jobWizardModel";

interface JobPostingWizardProps {
  onComplete: () => void;
  onCancel: () => void;
  initialData?: Partial<JobFormData>;
  userId: string;
  organizationId: string;
  variant?: "mobile" | "desktop";
  /** Shown in the preview so the employer sees the job the way candidates will. */
  company?: { name?: string | null; logoUrl?: string | null };
}

const AUDIENCE_ICONS: Record<string, LansaIconName> = { student: "learn", job_seeker: "jobs", freelancer: "card", entrepreneur: "company", visionary: "chart" };
const TONES = ["blue", "mango", "lagoon", "coral"] as const;

function Choices({ label, id, options, value, onChange, error, optional, note }: {
  label: string; id: string; options: string[]; value: string; onChange: (v: string) => void; error?: string; optional?: boolean; note?: string | null;
}) {
  return (
    <div className="jw-field" role="group" aria-labelledby={`${id}-label`}>
      <p className="jw-label" id={`${id}-label`}>{label}{optional && <span>Optional</span>}</p>
      <div className="jw-choices">
        {options.map((o) => (
          <button key={o} type="button" className="jw-choice" aria-pressed={value === o} onClick={() => onChange(optional && value === o ? "" : o)}>{o}</button>
        ))}
      </div>
      {note && <p className="jw-hint">{note}</p>}
      {error && <p className="jw-error" role="alert">{error}</p>}
    </div>
  );
}

function TagField({ id, label, hint, placeholder, items, onChange, error }: {
  id: string; label: string; hint: string; placeholder: string; items: string[]; onChange: (next: string[]) => void; error?: string;
}) {
  const [draft, setDraft] = useState("");
  const add = () => { onChange(addEntry(items, draft)); setDraft(""); };
  return (
    <div className="jw-field">
      <label className="jw-label" htmlFor={id}>{label}</label>
      <p className="jw-hint">{hint}</p>
      <div className="jw-tag-row">
        <input
          id={id} className="jw-input" value={draft} placeholder={placeholder} maxLength={120} enterKeyHint="done"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); } }}
          onBlur={() => { if (draft.trim()) add(); }}
        />
        <button type="button" className="jw-add" onClick={add} disabled={!draft.trim()}><LansaIcon name="plus" size={18} />Add</button>
      </div>
      {items.length > 0 && (
        <ul className="jw-tags" aria-label={label}>
          {items.map((t) => (
            <li key={t}>
              <span>{t}</span>
              <button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(items.filter((x) => x !== t))}><LansaIcon name="close" size={13} strokeWidth={2.6} /></button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="jw-error" role="alert">{error}</p>}
    </div>
  );
}

function JobPreview({ data, photoUrl, company, className = "" }: { data: JobFormData; photoUrl: string | null; company?: JobPostingWizardProps["company"]; className?: string }) {
  const pay = payLabel(data);
  const facts = [data.location.trim(), data.jobType, data.workType, data.experienceLevel].filter(Boolean);
  const audience = AUDIENCES.filter((a) => data.targetUserTypes.includes(a.value)).map((a) => a.label);
  return (
    <div className={`jw-preview-card ${className}`}>
      <div className="jw-preview-cover" data-empty={!photoUrl}>
        {photoUrl ? <img src={photoUrl} alt="" /> : <LansaIcon name="jobs" size={44} />}
        {data.category && <span className="jw-preview-cat">{data.category}</span>}
      </div>
      <div className="jw-preview-body">
        <div className="jw-preview-co">
          <span className="jw-preview-logo">{company?.logoUrl ? <img src={company.logoUrl} alt="" /> : <LansaIcon name="company" size={18} />}</span>
          <span>{company?.name || "Your company"}</span>
        </div>
        <p className="jw-preview-title" data-empty={!data.title.trim()}>{data.title.trim() || "Your job title"}</p>
        {facts.length > 0 && <p className="jw-preview-facts">{facts.join(" · ")}</p>}
        {pay && <p className="jw-preview-pay">{pay}</p>}
        {data.description.trim() && <p className="jw-preview-desc">{data.description.trim()}</p>}
        {data.skills.length > 0 && (
          <ul className="jw-preview-skills">
            {data.skills.slice(0, 6).map((s) => <li key={s}>{s}</li>)}
            {data.skills.length > 6 && <li>+{data.skills.length - 6}</li>}
          </ul>
        )}
        <p className="jw-preview-aud">{audience.length ? `Shown to ${audience.join(", ")}` : "Choose who should see this job"}</p>
      </div>
    </div>
  );
}

export function JobPostingWizard({ onComplete, onCancel, initialData = {}, userId, organizationId, variant = "desktop", company }: JobPostingWizardProps) {
  const key = draftKey(userId, organizationId);
  const hasInitial = Object.keys(initialData).length > 0;
  const restored = useMemo(() => {
    if (hasInitial) return null;
    try { return fromDraft(localStorage.getItem(key)); } catch { return null; }
    // Read once when the wizard opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [jobData, setJobData] = useState<JobFormData>(() => restored?.data ?? emptyJobForm(initialData));
  const [step, setStep] = useState(restored?.step ?? 0);
  const [reached, setReached] = useState(restored?.step ?? 0);
  const [showErrors, setShowErrors] = useState(false);
  const [showRestored, setShowRestored] = useState(!!restored);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submitLock = useRef(false);
  const published = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const current = WIZARD_STEPS[step];
  const errors = stepErrors(current.id, jobData);
  const shown = showErrors ? errors : {};
  const isLast = step === WIZARD_STEPS.length - 1;

  const set = <K extends keyof JobFormData>(field: K, value: JobFormData[K]) => setJobData((prev) => ({ ...prev, [field]: value }));

  // Keep typed details (never the photo) so closing the window does not lose the work.
  useEffect(() => {
    if (published.current) return;
    try {
      const raw = toDraft(jobData, step);
      if (raw) localStorage.setItem(key, raw); else localStorage.removeItem(key);
    } catch { /* storage unavailable: the form still works */ }
  }, [jobData, step, key]);

  useEffect(() => {
    if (!jobData.jobImage) { setPhotoUrl(jobData.jobImageUrl || null); return; }
    const url = URL.createObjectURL(jobData.jobImage);
    setPhotoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [jobData.jobImage, jobData.jobImageUrl]);

  const goTo = (index: number) => {
    setStep(index);
    setReached((r) => Math.max(r, index));
    setShowErrors(false);
    setSubmitError(null);
    scrollRef.current?.scrollTo({ top: 0 });
    requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
  };

  const startOver = () => {
    setJobData(emptyJobForm());
    setShowRestored(false);
    setReached(0);
    goTo(0);
  };

  const publish = async () => {
    if (submitLock.current) return;
    const gap = firstIncompleteStep(jobData);
    if (gap !== -1) { goTo(gap); setShowErrors(true); return; }
    submitLock.current = true; setIsSubmitting(true); setSubmitError(null);
    try {
      const result = await jobPostingService.createJobListing(userId, organizationId, jobData);
      if (result) {
        published.current = true;
        try { localStorage.removeItem(key); } catch { /* ignore */ }
        onComplete();
      } else {
        setSubmitError("This job was not posted. Your details are still here, so please try again.");
      }
    } catch (error) {
      console.error("Job submission error:", error);
      toast.error("Failed to post job. Please try again.");
      setSubmitError("This job was not posted. Your details are still here, so please try again.");
    } finally {
      submitLock.current = false; setIsSubmitting(false);
    }
  };

  const next = () => {
    if (Object.keys(errors).length) { setShowErrors(true); scrollRef.current?.querySelector<HTMLElement>(".jw-error")?.scrollIntoView({ block: "center" }); return; }
    if (isLast) publish(); else goTo(step + 1);
  };

  const pickPhoto = (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setPhotoError("Choose an image file, such as a JPG or PNG."); return; }
    if (file.size > MAX_PHOTO_BYTES) { setPhotoError("That photo is larger than 2 MB. Choose a smaller one."); return; }
    setPhotoError(null);
    set("jobImage", file);
  };
  const removePhoto = () => { setJobData((p) => ({ ...p, jobImage: null, jobImageUrl: "" })); setPhotoError(null); if (fileRef.current) fileRef.current.value = ""; };

  const allAudiences = jobData.targetUserTypes.length === AUDIENCES.length;
  const toggleAudience = (v: string) => set("targetUserTypes", jobData.targetUserTypes.includes(v) ? jobData.targetUserTypes.filter((t) => t !== v) : [...jobData.targetUserTypes, v]);

  const summary: Array<{ id: WizardStepId; label: string; value: string }> = [
    { id: "audience", label: "Audience", value: AUDIENCES.filter((a) => jobData.targetUserTypes.includes(a.value)).map((a) => a.label).join(", ") },
    { id: "role", label: "The role", value: [jobData.title.trim(), jobData.category, jobData.jobType, jobData.workType, jobData.location.trim()].filter(Boolean).join(" · ") },
    { id: "offer", label: "The offer", value: [payLabel(jobData), jobData.experienceLevel, jobData.benefits.length ? `${jobData.benefits.length} ${jobData.benefits.length === 1 ? "benefit" : "benefits"}` : ""].filter(Boolean).join(" · ") || "No pay or benefits added" },
    { id: "details", label: "Details", value: [`${jobData.skills.length} ${jobData.skills.length === 1 ? "skill" : "skills"}`, `${jobData.requirements.length} ${jobData.requirements.length === 1 ? "requirement" : "requirements"}`].join(" · ") },
  ];

  const body: Record<WizardStepId, JSX.Element> = {
    audience: (
      <div className="jw-field" role="group" aria-label="Who is this job for">
        <div className="jw-aud-head">
          <p className="jw-hint">{jobData.targetUserTypes.length ? `${jobData.targetUserTypes.length} of ${AUDIENCES.length} selected` : "Select one or more"}</p>
          <button type="button" className="jw-link" onClick={() => set("targetUserTypes", allAudiences ? [] : AUDIENCES.map((a) => a.value))}>{allAudiences ? "Clear all" : "Select all"}</button>
        </div>
        <div className="jw-auds">
          {AUDIENCES.map((a, i) => (
            <button key={a.value} type="button" className="jw-aud" data-tone={TONES[i % TONES.length]} aria-pressed={jobData.targetUserTypes.includes(a.value)} onClick={() => toggleAudience(a.value)}>
              <span className="jw-aud-icon"><LansaIcon name={AUDIENCE_ICONS[a.value]} size={22} /></span>
              <span className="jw-aud-text"><strong>{a.label}</strong><span>{a.hint}</span></span>
              <span className="jw-aud-check" aria-hidden><LansaIcon name="check" size={14} strokeWidth={3} /></span>
            </button>
          ))}
        </div>
        {shown.targetUserTypes && <p className="jw-error" role="alert">{shown.targetUserTypes}</p>}
      </div>
    ),
    role: (
      <>
        <div className="jw-field">
          <label className="jw-label" htmlFor="jw-title">Job title</label>
          <input id="jw-title" className="jw-input" value={jobData.title} maxLength={150} placeholder="For example: Front desk agent" aria-invalid={!!shown.title} onChange={(e) => set("title", e.target.value)} />
          {shown.title && <p className="jw-error" role="alert">{shown.title}</p>}
        </div>
        <Choices id="jw-cat" label="Category" options={WIZARD_CATEGORIES} value={jobData.category} onChange={(v) => set("category", v)} error={shown.category} />
        <Choices id="jw-type" label="Job type" options={WIZARD_JOB_TYPES} value={jobData.jobType} onChange={(v) => set("jobType", v)} error={shown.jobType}
          note={jobData.jobType === "Temporary" ? "Temporary roles are listed as Contract on the job page." : null} />
        <Choices id="jw-work" label="Where the work happens" options={WIZARD_WORK_TYPES} value={jobData.workType} onChange={(v) => set("workType", v)} optional />
        <div className="jw-field">
          <label className="jw-label" htmlFor="jw-loc">Location</label>
          <input id="jw-loc" className="jw-input" value={jobData.location} maxLength={120} placeholder="For example: Willemstad, Curaçao" aria-invalid={!!shown.location} onChange={(e) => set("location", e.target.value)} />
          {shown.location && <p className="jw-error" role="alert">{shown.location}</p>}
        </div>
      </>
    ),
    offer: (
      <>
        <div className="jw-field" role="group" aria-labelledby="jw-pay-label">
          <p className="jw-label" id="jw-pay-label">Pay range<span>Optional</span></p>
          <div className="jw-pay">
            <select className="jw-input" aria-label="Currency" value={jobData.currency} onChange={(e) => set("currency", e.target.value)}>
              {WIZARD_CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input className="jw-input" aria-label="Minimum pay" type="number" inputMode="numeric" min={0} placeholder="From" value={jobData.salaryMin} aria-invalid={!!shown.salary} onChange={(e) => set("salaryMin", e.target.value)} />
            <input className="jw-input" aria-label="Maximum pay" type="number" inputMode="numeric" min={0} placeholder="Up to" value={jobData.salaryMax} aria-invalid={!!shown.salary} onChange={(e) => set("salaryMax", e.target.value)} />
          </div>
          {payLabel(jobData) && !shown.salary && <p className="jw-hint">Candidates will see: {payLabel(jobData)}</p>}
          {shown.salary && <p className="jw-error" role="alert">{shown.salary}</p>}
        </div>
        <Choices id="jw-exp" label="Experience level" options={WIZARD_EXPERIENCE} value={jobData.experienceLevel} onChange={(v) => set("experienceLevel", v)} optional />
        <TagField id="jw-benefit" label="Benefits and perks" hint="Optional. Add one at a time, such as health insurance or staff meals." placeholder="Add a benefit" items={jobData.benefits} onChange={(v) => set("benefits", v)} />
      </>
    ),
    details: (
      <>
        <div className="jw-field">
          <label className="jw-label" htmlFor="jw-desc">Job description</label>
          <textarea id="jw-desc" className="jw-input jw-textarea" value={jobData.description} rows={7} placeholder="What will this person do each day? Who will they work with? What makes your workplace a good place to be?" aria-invalid={!!shown.description} onChange={(e) => set("description", e.target.value)} />
          <p className="jw-hint">{jobData.description.trim().length < 120 ? "A few clear sentences is enough. Aim for at least three." : "Good length."}</p>
          {shown.description && <p className="jw-error" role="alert">{shown.description}</p>}
        </div>
        <TagField id="jw-skill" label="Skills" hint="Used to match your job with the right candidates. Press Enter after each one." placeholder="Add a skill" items={jobData.skills} onChange={(v) => set("skills", v)} error={shown.skills} />
        <TagField id="jw-req" label="Requirements" hint="Must-haves, such as a language, a licence or years of experience." placeholder="Add a requirement" items={jobData.requirements} onChange={(v) => set("requirements", v)} />
      </>
    ),
    publish: (
      <>
        <div className="jw-field">
          <p className="jw-label">Photo<span>Optional</span></p>
          <div className="jw-photo">
            <span className="jw-photo-thumb" data-empty={!photoUrl}>{photoUrl ? <img src={photoUrl} alt="Job photo" /> : <LansaIcon name="image" size={26} />}</span>
            <div className="jw-photo-text">
              <strong>{photoUrl ? "Photo added" : "Make your job stand out"}</strong>
              <span>A square photo of your team or workplace works best. JPG or PNG, up to 2 MB.</span>
              <div className="jw-photo-actions">
                <button type="button" className="jw-add" onClick={() => fileRef.current?.click()}><LansaIcon name="image" size={18} />{photoUrl ? "Replace photo" : "Choose a photo"}</button>
                {photoUrl && <button type="button" className="jw-link" onClick={removePhoto}>Remove</button>}
              </div>
            </div>
            <input ref={fileRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label="Job photo file" onChange={(e) => pickPhoto(e.target.files?.[0])} />
          </div>
          {photoError && <p className="jw-error" role="alert">{photoError}</p>}
        </div>
        <div className="jw-field">
          <p className="jw-label">Your job at a glance</p>
          <ul className="jw-summary">
            {summary.map((s) => (
              <li key={s.id}>
                <div><span>{s.label}</span><p>{s.value}</p></div>
                <button type="button" className="jw-link" onClick={() => goTo(WIZARD_STEPS.findIndex((x) => x.id === s.id))} aria-label={`Edit ${s.label}`}><LansaIcon name="edit" size={16} />Edit</button>
              </li>
            ))}
          </ul>
        </div>
        <JobPreview data={jobData} photoUrl={photoUrl} company={company} className="jw-preview-inline" />
        <p className="jw-hint">Your job goes live as soon as you publish it. You can edit or close it any time from Jobs.</p>
      </>
    ),
  };

  return (
    <div className="jw employer-theme" data-variant={variant}>
      <nav className="jw-steps" aria-label="Steps">
        <ol>
          {WIZARD_STEPS.map((s, i) => {
            const done = i < step && isStepComplete(s.id, jobData);
            return (
              <li key={s.id} data-state={i === step ? "current" : done ? "done" : "todo"}>
                <button type="button" disabled={i > reached || isSubmitting} aria-current={i === step ? "step" : undefined} onClick={() => goTo(i)}>
                  <span className="jw-step-dot" aria-hidden>{done ? <LansaIcon name="check" size={13} strokeWidth={3.2} /> : i + 1}</span>
                  <span className="jw-step-label">{s.label}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="jw-main">
        <div className="jw-form" ref={scrollRef}>
          {showRestored && (
            <div className="jw-restored" role="status">
              <p><strong>Welcome back.</strong> We kept the job you were writing.</p>
              <button type="button" className="jw-link" onClick={startOver}>Start over</button>
            </div>
          )}
          <div className="jw-step" key={current.id}>
            <header className="jw-head">
              <p className="jw-count">Step {step + 1} of {WIZARD_STEPS.length}</p>
              <h3 ref={headingRef} tabIndex={-1}>{current.title}</h3>
              <p>{current.description}</p>
            </header>
            {body[current.id]}
          </div>
        </div>

        <aside className="jw-aside" aria-label="Preview">
          <p className="jw-aside-eyebrow">Live preview</p>
          <p className="jw-aside-title">How candidates see your job</p>
          <JobPreview data={jobData} photoUrl={photoUrl} company={company} />
          <p className="jw-aside-note">It fills in as you type.</p>
        </aside>
      </div>

      <footer className="jw-foot">
        {submitError && <p className="jw-foot-error" role="alert">{submitError}</p>}
        <button type="button" className="jw-btn jw-btn-ghost" onClick={step === 0 ? onCancel : () => goTo(step - 1)} disabled={isSubmitting}>
          {step === 0 ? "Cancel" : <><LansaIcon name="back" size={18} />Back</>}
        </button>
        <p className="jw-foot-note">Saved on this device as you go</p>
        <button type="button" className="jw-btn jw-btn-primary" onClick={next} disabled={isSubmitting} aria-busy={isSubmitting}>
          {isSubmitting ? <><Loader2 size={18} className="animate-spin" />Publishing…</> : isLast ? "Publish job" : <>Continue<LansaIcon name="chevron" size={18} /></>}
        </button>
      </footer>
    </div>
  );
}
