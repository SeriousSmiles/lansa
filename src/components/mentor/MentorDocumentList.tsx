import { useRef, useState } from "react";
import { toast } from "sonner";
import { FileText, Loader2, Plus, ShieldAlert, Trash2, Download, ArrowLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { TopicFields } from "@/components/resources/TopicFields";
import { useMentorProfile } from "@/hooks/useMentorProfile";
import { downloadMentorDocument, useDocumentActions, useMyDocuments } from "@/components/resources/useMentorDocuments";
import { useMentorSubscription } from "@/hooks/useMentorSubscription";
import { TierBadge } from "./TierBadge";
import { canAddDocument, documentLimit, DOCUMENT_ACCEPT, FILE_KIND_LABEL, INDUSTRIES, SCENARIOS, documentProblem, fileSizeLabel, topicLabel } from "@/lib/resources/resourceLibraryModel";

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
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={onBack} aria-label="Back to my documents"><ArrowLeft className="h-4 w-4" /></Button>
          <CardTitle>Share a document</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="doc-file">File (PDF, Word, PowerPoint or Excel, up to 20 MB)</Label>
            <Input id="doc-file" ref={fileRef} type="file" accept={DOCUMENT_ACCEPT} onChange={(e) => pick(e.target.files?.[0] ?? null)} />
            {file && <p className="text-xs text-muted-foreground">{file.name} · {fileSizeLabel(file.size)}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="doc-title">Title</Label>
            <Input id="doc-title" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Interview preparation checklist" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="doc-desc">What is it and who is it for?</Label>
            <Textarea id="doc-desc" value={description} maxLength={600} rows={3} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <TopicFields industry={industry} scenario={scenario} onIndustry={setIndustry} onScenario={setScenario} />
          <div className="flex items-center gap-2">
            <Switch id="doc-publish" checked={publish} onCheckedChange={setPublish} />
            <Label htmlFor="doc-publish">Show it in Resources right away</Label>
          </div>
          <Button type="submit" className="w-full" disabled={create.isPending}>
            {create.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            {create.isPending ? "Uploading…" : "Share document"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function MentorDocumentList() {
  const { data: docs = [], isLoading, isError, refetch } = useMyDocuments();
  const { data: profile } = useMentorProfile();
  const { setPublished, remove } = useDocumentActions();
  const [adding, setAdding] = useState(false);
  const { data: subscription } = useMentorSubscription();
  const isApproved = profile?.approval_status === "approved";
  const tier = subscription?.tier || "free";
  const limit = documentLimit(tier);
  const canAdd = canAddDocument(tier, docs.length);

  if (adding) return <DocumentForm onBack={() => setAdding(false)} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">My Documents</h2>
          <p className="text-sm text-muted-foreground">
            {docs.length} / {limit === Infinity ? "∞" : limit} documents used
            <TierBadge tier={tier} className="ml-2" />
          </p>
          <p className="text-sm text-muted-foreground">Worksheets, checklists and handouts that members can download from Resources.</p>
        </div>
        <Button onClick={() => setAdding(true)} disabled={!isApproved || !canAdd || isLoading} className="gap-1"><Plus className="h-4 w-4" /> Add Document</Button>
      </div>

      {!isApproved && (
        <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800">
          <CardContent className="py-3 text-sm flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-600 flex-shrink-0" />
            <span>Your account must be approved before you can share documents.</span>
          </CardContent>
        </Card>
      )}

      {isApproved && !canAdd && !isLoading && (
        <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800">
          <CardContent className="py-3 text-sm">You've reached your document limit. Upgrade your plan to share more, or delete one first.</CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="flex justify-center p-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : isError ? (
        <Card><CardContent className="py-10 text-center space-y-3">
          <p className="font-medium">We could not load your documents</p>
          <Button variant="outline" onClick={() => refetch()}>Try again</Button>
        </CardContent></Card>
      ) : docs.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">
          <p className="text-lg font-medium">No documents yet</p>
          <p className="text-sm mt-1">Share your first handout or checklist with LANSA members</p>
        </CardContent></Card>
      ) : (
        <div className="space-y-3">
          {docs.map((d) => (
            <Card key={d.id}>
              <CardContent className="p-3 flex flex-col sm:flex-row gap-3 sm:items-center">
                <div className="flex gap-3 min-w-0 flex-1">
                  <div className="flex-shrink-0 w-12 h-12 rounded-md bg-muted grid place-items-center"><FileText className="h-5 w-5" /></div>
                  <div className="min-w-0">
                    <p className="font-medium break-words">{d.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {[FILE_KIND_LABEL[d.file_kind], fileSizeLabel(d.file_size), topicLabel(INDUSTRIES, d.industry), topicLabel(SCENARIOS, d.scenario)].filter(Boolean).join(" · ")}
                    </p>
                    <Badge variant={d.is_published ? "default" : "secondary"} className="mt-1">{d.is_published ? "Visible in Resources" : "Draft"}</Badge>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Switch checked={d.is_published} disabled={setPublished.isPending || (!isApproved && !d.is_published)} aria-label={`Show ${d.title} in Resources`}
                    onCheckedChange={(v) => setPublished.mutate({ id: d.id, publish: v }, { onError: () => toast.error("We could not change that. Please try again.") })} />
                  <Button variant="ghost" size="icon" aria-label={`Download ${d.title}`}
                    onClick={() => downloadMentorDocument(d).catch(() => toast.error("We could not open this document."))}><Download className="h-4 w-4" /></Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild><Button variant="ghost" size="icon" aria-label={`Delete ${d.title}`}><Trash2 className="h-4 w-4 text-destructive" /></Button></AlertDialogTrigger>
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
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
