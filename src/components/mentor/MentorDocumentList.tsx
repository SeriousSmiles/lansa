import { useRef, useState } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { LansaIcon } from "@/components/common/LansaIcon";
import { TopicFields } from "@/components/resources/TopicFields";
import { downloadMentorDocument, useDocumentActions, useMyDocuments } from "@/components/resources/useMentorDocuments";
import { canAddDocument, documentLimit, DOCUMENT_ACCEPT, FILE_KIND_LABEL, INDUSTRIES, SCENARIOS, documentProblem, fileSizeLabel, topicLabel } from "@/lib/resources/resourceLibraryModel";
import type { MentorTier } from "@/lib/pricing/pricingModel";
import { usage, type MentorTab } from "@/lib/mentor/mentorModel";
import { MentorEmpty, MentorField, MentorLoading, MentorMeter, MentorNote, MentorPanel, MentorPill } from "./mentorUi";

function DocumentForm({ onBack }: { onBack: () => void }) {
  const { create } = useDocumentActions();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [industry, setIndustry] = useState<string | null>(null);
  const [scenario, setScenario] = useState<string | null>(null);
  const [publish, setPublish] = useState(true);

  const pick = (f: File | null) => {
    setFile(f);
    if (f && !title) setTitle(f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").slice(0, 120));
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const problem = documentProblem({ title, description, fileName: file?.name ?? null, fileSize: file?.size ?? null });
    if (problem) { toast.error(problem); return; }
    create.mutate({ title, description, industry, scenario, file: file!, publish }, {
      onSuccess: () => { toast.success(publish ? "Document shared" : "Document saved as a draft"); onBack(); },
      onError: (err) => toast.error((err as Error).message),
    });
  };

  return (
    <MentorPanel
      title="Share a document"
      description="PDF, Word, PowerPoint or Excel, up to 20 MB."
      action={<button type="button" className="mn-btn is-light" onClick={onBack}><LansaIcon name="back" size={18} />Back to documents</button>}
    >
      <form onSubmit={submit} className="mn-form">
        <MentorField id="doc-file" label="File" hint={file ? `${file.name} · ${fileSizeLabel(file.size)}` : undefined}>
          <input id="doc-file" className="mn-input" ref={fileRef} type="file" accept={DOCUMENT_ACCEPT} onChange={(e) => pick(e.target.files?.[0] ?? null)} />
        </MentorField>
        <MentorField id="doc-title" label="Title">
          <input id="doc-title" className="mn-input" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="Interview preparation checklist" required />
        </MentorField>
        <MentorField id="doc-desc" label="What is it and who is it for?">
          <textarea id="doc-desc" className="mn-input" value={description} maxLength={600} rows={3} onChange={(e) => setDescription(e.target.value)} />
        </MentorField>
        <TopicFields industry={industry} scenario={scenario} onIndustry={setIndustry} onScenario={setScenario} />
        <label className="mn-switch"><Switch id="doc-publish" checked={publish} onCheckedChange={setPublish} />Show it in Resources right away</label>
        <button type="submit" className="mn-btn is-wide" disabled={create.isPending}>{create.isPending ? "Uploading…" : "Share document"}</button>
      </form>
    </MentorPanel>
  );
}

export function MentorDocumentList({ tier, approved, onTab }: { tier: MentorTier; approved: boolean; onTab: (t: MentorTab) => void }) {
  const { data: docs = [], isLoading, isError, refetch } = useMyDocuments();
  const { setPublished, remove } = useDocumentActions();
  const [adding, setAdding] = useState(false);
  const use = usage(docs.length, documentLimit(tier));
  const canAdd = approved && canAddDocument(tier, docs.length) && !isLoading && !isError;

  if (adding) return <DocumentForm onBack={() => setAdding(false)} />;

  return (
    <>
      {!approved && <MentorNote title="Waiting for approval">You can share documents once our team has approved your account.</MentorNote>}
      {approved && use.full && !isLoading && (
        <MentorNote icon="billing" title="You have used your documents" action={<button type="button" className="mn-btn is-light" onClick={() => onTab("plan")}>See plans</button>}>Move up a plan to share more, or delete one first.</MentorNote>
      )}
      <MentorPanel
        title="Documents"
        description={<>{use.label} used</>}
        action={<button type="button" className="mn-btn" disabled={!canAdd} onClick={() => setAdding(true)}><LansaIcon name="plus" size={18} />Add a document</button>}
      >
        <div className="mb-3" style={{ maxWidth: 320 }}><MentorMeter share={use.share} label="Documents used" /></div>
        {isLoading ? <MentorLoading /> : isError ? (
          <MentorEmpty icon="refresh" title="We could not load your documents" action={<button type="button" className="mn-btn is-light" onClick={() => refetch()}>Try again</button>} />
        ) : docs.length === 0 ? (
          <MentorEmpty icon="resume" title="No documents yet">Share a handout or checklist and members can download it from Resources.</MentorEmpty>
        ) : (
          <ul className="mn-list">
            {docs.map((d) => (
              <li key={d.id} className="mn-row">
                <span className="mn-thumb is-doc"><LansaIcon name="resume" size={22} /></span>
                <div className="mn-row-body">
                  <p className="mn-row-title">{d.title}</p>
                  <div className="mn-row-meta">
                    <MentorPill tone={d.is_published ? "lagoon" : undefined}>{d.is_published ? "Visible" : "Draft"}</MentorPill>
                    <span>{[FILE_KIND_LABEL[d.file_kind], fileSizeLabel(d.file_size), topicLabel(INDUSTRIES, d.industry), topicLabel(SCENARIOS, d.scenario)].filter(Boolean).join(" · ")}</span>
                  </div>
                </div>
                <div className="mn-row-actions">
                  <Switch checked={d.is_published} disabled={setPublished.isPending || (!approved && !d.is_published)} aria-label={`Show ${d.title} in Resources`}
                    onCheckedChange={(v) => setPublished.mutate({ id: d.id, publish: v }, { onError: () => toast.error("We could not change that. Please try again.") })} />
                  <button type="button" className="mn-icon" aria-label={`Download ${d.title}`}
                    onClick={() => downloadMentorDocument(d).catch(() => toast.error("We could not open this document."))}><LansaIcon name="download" size={20} /></button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild><button type="button" className="mn-icon is-danger" aria-label={`Delete ${d.title}`}><LansaIcon name="delete" size={20} /></button></AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete this document?</AlertDialogTitle>
                        <AlertDialogDescription>"{d.title}" will be removed from Resources and the file deleted. This cannot be undone.</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => remove.mutate(d, { onSuccess: () => toast.success("Document deleted"), onError: () => toast.error("We could not delete it. Please try again.") })}>Delete</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </li>
            ))}
          </ul>
        )}
      </MentorPanel>
    </>
  );
}
