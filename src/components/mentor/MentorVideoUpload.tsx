import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { LansaIcon } from "@/components/common/LansaIcon";
import { MentorField, MentorPanel } from "./mentorUi";
import { useCreateMentorVideo } from "@/hooks/useMentorVideos";
import { extractYouTubeId, getYouTubeThumbnail } from "@/hooks/useContentVideos";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { TopicFields } from "@/components/resources/TopicFields";

interface MentorVideoUploadProps {
  onBack: () => void;
}

export function MentorVideoUpload({ onBack }: MentorVideoUploadProps) {
  const createVideo = useCreateMentorVideo();
  const [sourceType, setSourceType] = useState<"youtube" | "native">("youtube");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [duration, setDuration] = useState("");
  const [educationType, setEducationType] = useState("");
  const [transformationPromise, setTransformationPromise] = useState("");
  const [category, setCategory] = useState("");
  const [industry, setIndustry] = useState<string | null>(null);
  const [scenario, setScenario] = useState<string | null>(null);
  const [isPublished, setIsPublished] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [storagePath, setStoragePath] = useState("");

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 100 * 1024 * 1024) {
      toast.error("File too large. Maximum 100MB.");
      return;
    }
    setUploading(true);
    try {
      const path = `mentor/${Date.now()}-${file.name}`;
      const { error } = await supabase.storage.from("content-videos").upload(path, file);
      if (error) throw error;
      setStoragePath(path);
      if (!title) setTitle(file.name.replace(/\.[^.]+$/, ""));
      toast.success("File uploaded");
    } catch (err: any) {
      toast.error("Upload failed: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    let thumbnailUrl: string | null = null;
    if (sourceType === "youtube" && youtubeUrl) {
      const ytId = extractYouTubeId(youtubeUrl);
      if (!ytId) {
        toast.error("Invalid YouTube URL");
        return;
      }
      thumbnailUrl = getYouTubeThumbnail(ytId);
    }

    createVideo.mutate(
      {
        title,
        description: description || null,
        source_type: sourceType,
        youtube_url: sourceType === "youtube" ? youtubeUrl : null,
        storage_path: sourceType === "native" ? storagePath : null,
        thumbnail_url: thumbnailUrl,
        duration_seconds: duration ? parseInt(duration) * 60 : null,
        education_type: educationType || null,
        transformation_promise: transformationPromise || null,
        category: category || null,
        industry,
        scenario,
        is_published: isPublished,
        created_by: null,
      },
      {
        onSuccess: () => onBack(),
      }
    );
  };

  return (
    <MentorPanel
      title="Add a video"
      description="Paste a YouTube link or upload a lesson."
      action={<button type="button" className="mn-btn is-light" onClick={onBack}><LansaIcon name="back" size={18} />Back to videos</button>}
    >
      <form onSubmit={handleSubmit} className="mn-form">
        <div className="mn-seg" role="radiogroup" aria-label="Where the video comes from">
          <button type="button" role="radio" aria-checked={sourceType === "youtube"} onClick={() => setSourceType("youtube")}><LansaIcon name="link" size={16} />YouTube link</button>
          <button type="button" role="radio" aria-checked={sourceType === "native"} onClick={() => setSourceType("native")}><LansaIcon name="video" size={16} />Upload a file</button>
        </div>
        {sourceType === "youtube" ? (
          <MentorField id="mv-url" label="YouTube link">
            <input id="mv-url" className="mn-input" inputMode="url" value={youtubeUrl} onChange={(e) => setYoutubeUrl(e.target.value)} placeholder="https://youtube.com/watch?v=..." required />
          </MentorField>
        ) : (
          <MentorField id="mv-file" label="Video file" hint={uploading ? "Uploading…" : storagePath ? "File uploaded." : "Up to 100 MB"}>
            <input id="mv-file" className="mn-input" type="file" accept="video/*" onChange={handleFileUpload} disabled={uploading} />
          </MentorField>
        )}
        <MentorField id="mv-title" label="Title">
          <input id="mv-title" className="mn-input" value={title} onChange={(e) => setTitle(e.target.value)} required />
        </MentorField>
        <MentorField id="mv-desc" label="What is it about?">
          <textarea id="mv-desc" className="mn-input" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
        </MentorField>
        <div className="mn-row2">
          <MentorField id="mv-min" label="Length in minutes">
            <input id="mv-min" className="mn-input" type="number" inputMode="numeric" value={duration} onChange={(e) => setDuration(e.target.value)} min="1" />
          </MentorField>
          <MentorField id="mv-cat" label="Category" hint="For example: Interview skills">
            <input id="mv-cat" className="mn-input" value={category} onChange={(e) => setCategory(e.target.value)} />
          </MentorField>
        </div>
        <TopicFields industry={industry} scenario={scenario} onIndustry={setIndustry} onScenario={setScenario} />
        <MentorField id="mv-type" label="Kind of learning" hint="For example: Career development">
          <input id="mv-type" className="mn-input" value={educationType} onChange={(e) => setEducationType(e.target.value)} />
        </MentorField>
        <MentorField id="mv-promise" label="What will members be able to do afterwards?">
          <textarea id="mv-promise" className="mn-input" value={transformationPromise} onChange={(e) => setTransformationPromise(e.target.value)} rows={2} />
        </MentorField>
        <label className="mn-switch"><Switch checked={isPublished} onCheckedChange={setIsPublished} />Show it to members right away</label>
        <button type="submit" className="mn-btn is-wide" disabled={createVideo.isPending || uploading || (sourceType === "native" && !storagePath)}>
          {createVideo.isPending ? "Adding…" : "Add video"}
        </button>
      </form>
    </MentorPanel>
  );
}
