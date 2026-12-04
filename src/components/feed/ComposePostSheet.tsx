import { useEffect, useRef, useState } from "react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Loader2 } from "lucide-react";
import { LansaIcon } from "@/components/common/LansaIcon";
import { Button } from "@/components/ui/button";
import { FeedAvatar } from "./FeedAvatar";
import { BODY_MAX, TITLE_MAX, IMAGE_RATIOS, validatePostImage, type ImageRatio, FEED_CATEGORIES, type FeedCategory, type PostDraft, validatePost } from "./careerFeedModel";
import { careerFeedService, type CareerPost } from "@/services/careerFeedService";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (post: CareerPost) => void;
  defaultCategory?: FeedCategory;
  author?: { name?: string | null; profile_image?: string | null };
}

export function ComposePostSheet({ open, onOpenChange, onCreated, defaultCategory = "update", author }: Props) {
  const [draft, setDraft] = useState<PostDraft>({ category: defaultCategory, body: "", title: "", work_url: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof PostDraft, string>>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [picture, setPicture] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [ratio, setRatio] = useState<ImageRatio>("square");
  const [imageError, setImageError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!picture) { setPreview(null); return; }
    const url = URL.createObjectURL(picture); setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [picture]);

  useEffect(() => { if (open) { setDraft({ category: defaultCategory, body: "", title: "", work_url: "" }); setErrors({}); setServerError(null); setPicture(null); setRatio("square"); setImageError(null); } }, [open, defaultCategory]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = validatePost(draft);
    if (r.ok === false) { setErrors(r.errors); return; }
    setErrors({}); setServerError(null); setSaving(true);
    try {
      const post = await careerFeedService.create(r.value, picture, ratio);
      onCreated(post);
      onOpenChange(false);
    } catch (err: any) {
      setServerError(err?.message?.includes("https") ? "That link was not accepted. Use a full https:// address." : "Your post could not be published. Check your connection and try again.");
    } finally { setSaving(false); }
  };

  const field = (k: keyof PostDraft) => (errors[k] ? { "aria-invalid": true, "aria-describedby": `compose-${k}-err` } : {});
  const updateField = (key: "title" | "body" | "work_url", value: string) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
    setServerError(null);
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !saving && onOpenChange(o)}>
      <SheetContent side="bottom" className="seeker-theme ee-sheet sk-compose-sheet z-[130] max-h-[92dvh] overflow-y-auto p-0 [&>button]:hidden">
        <form onSubmit={submit} className="flex flex-col" noValidate>
          <div className="ee-header">
            <Button variant="ghost" type="button" className="ee-icon-btn" aria-label="Close" disabled={saving} onClick={() => onOpenChange(false)}><LansaIcon name="close" size={22} /></Button>
            <SheetTitle asChild><h1>Create a post</h1></SheetTitle>
            <Button variant="ghost" type="submit" className="ee-primary !min-h-[44px] !px-5 mr-2" disabled={saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Post"}</Button>
          </div>
          <div className="ee-body">
            <div className="sk-compose-author"><FeedAvatar name={author?.name} photo={author?.profile_image} /><div><strong>{author?.name || "Your post"}</strong><SheetDescription className="text-xs text-muted-foreground">Your name, profile photo and post are visible to LANSA members.</SheetDescription></div></div>
            <fieldset>
              <legend className="ee-section-label">Category</legend>
              <div className="ee-chips" role="radiogroup" aria-label="Category">
                {FEED_CATEGORIES.map((c) => (
                  <Button variant="ghost" key={c.id} type="button" role="radio" aria-checked={draft.category === c.id} aria-pressed={draft.category === c.id} className="ee-chip" disabled={saving} onClick={() => setDraft((d) => ({ ...d, category: c.id }))}>{c.id === "work_sample" ? "Work sample" : c.label.replace(/s$/, "")}</Button>
                ))}
              </div>
            </fieldset>
            <label className="sk-field">
              <span>Title {draft.category === "work_sample" ? "" : <em>(optional)</em>}</span>
              <input value={draft.title} disabled={saving} maxLength={TITLE_MAX} onChange={(e) => updateField("title", e.target.value)} {...field("title")} placeholder={draft.category === "work_sample" ? "e.g. Event menu design" : "Add a headline"} />
              {errors.title && <small id="compose-title-err" role="alert">{errors.title}</small>}
            </label>
            <label className="sk-field">
              <span>What would you like to share?</span>
              <textarea rows={4} disabled={saving} value={draft.body} onChange={(e) => updateField("body", e.target.value)} {...field("body")} placeholder="What are you working on or proud of today?" />
              <small className={draft.body.trim().length > BODY_MAX ? "text-destructive" : ""}>{draft.body.trim().length}/{BODY_MAX}</small>
              {errors.body && <small id="compose-body-err" role="alert">{errors.body}</small>}
            </label>
            <input ref={input} type="file" className="sr-only" aria-label="Choose a post picture" accept="image/jpeg,image/png,image/webp" disabled={saving} onChange={(e) => {
              const file = e.target.files?.[0]; e.target.value = "";
              if (!file) return;
              const error = validatePostImage(file); setImageError(error);
              if (!error) setPicture(file);
            }} />
            <div className="sk-compose-picture">
              {preview ? <>
                <div className={`sk-post-media is-${ratio}`}><img src={preview} alt="Your post picture preview" /><Button variant="ghost" type="button" className="sk-picture-remove" aria-label="Remove picture" disabled={saving} onClick={() => setPicture(null)}><LansaIcon name="close" size={20} /></Button></div>
                <div className="sk-ratios" role="group" aria-label="Picture framing">{IMAGE_RATIOS.map((r) => <Button variant="ghost" key={r.id} type="button" aria-pressed={ratio === r.id} disabled={saving} onClick={() => setRatio(r.id)}><span className={`sk-ratio-symbol is-${r.id}`} aria-hidden="true" /><span>{r.label}<small>{r.dimensions}</small></span></Button>)}</div>
              </> : <Button variant="ghost" type="button" className="sk-add-picture" disabled={saving} onClick={() => input.current?.click()}><LansaIcon name="image" size={26} /><span>Add a picture<small>JPG, PNG or WebP · up to 8 MB</small></span><LansaIcon name="chevron" size={20} /></Button>}
              {imageError && <p role="alert" className="text-sm text-destructive mt-2">{imageError}</p>}
            </div>
            <label className="sk-field">
              <span>Work link <em>(optional)</em></span>
              <input inputMode="url" disabled={saving} type="url" value={draft.work_url} onChange={(e) => updateField("work_url", e.target.value)} {...field("work_url")} placeholder="https://" />
              {errors.work_url && <small id="compose-work_url-err" role="alert">{errors.work_url}</small>}
            </label>
            {serverError && <p role="alert" className="text-sm text-destructive">{serverError}</p>}
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
