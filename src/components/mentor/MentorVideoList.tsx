import { useState } from "react";
import { useMentorVideos, useDeleteMentorVideo } from "@/hooks/useMentorVideos";
import { formatDuration, extractYouTubeId, getYouTubeThumbnail } from "@/hooks/useContentVideos";
import { LansaIcon } from "@/components/common/LansaIcon";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { MENTOR_PLANS, type MentorTier } from "@/lib/pricing/pricingModel";
import { usage, type MentorTab } from "@/lib/mentor/mentorModel";
import { MentorVideoUpload } from "./MentorVideoUpload";
import { MentorEmpty, MentorLoading, MentorMeter, MentorNote, MentorPanel, MentorPill } from "./mentorUi";

export function MentorVideoList({ tier, approved, onTab }: { tier: MentorTier; approved: boolean; onTab: (t: MentorTab) => void }) {
  const { data: videos = [], isLoading, isError, refetch } = useMentorVideos();
  const deleteVideo = useDeleteMentorVideo();
  const [adding, setAdding] = useState(false);
  const use = usage(videos.length, MENTOR_PLANS[tier].items);
  const canAdd = approved && !use.full && !isLoading && !isError;

  if (adding) return <MentorVideoUpload onBack={() => setAdding(false)} />;

  return (
    <>
      {!approved && <MentorNote title="Waiting for approval">You can add and show videos once our team has approved your account.</MentorNote>}
      {approved && use.full && !isLoading && (
        <MentorNote icon="billing" title="You have used your videos" action={<button type="button" className="mn-btn is-light" onClick={() => onTab("plan")}>See plans</button>}>Move up a plan to add more, or delete one first.</MentorNote>
      )}
      <MentorPanel
        title="Videos"
        description={<>{use.label} used</>}
        action={<button type="button" className="mn-btn" disabled={!canAdd} onClick={() => setAdding(true)}><LansaIcon name="plus" size={18} />Add a video</button>}
      >
        <div className="mb-3" style={{ maxWidth: 320 }}><MentorMeter share={use.share} label="Videos used" /></div>
        {isLoading ? <MentorLoading /> : isError ? (
          <MentorEmpty icon="refresh" title="We could not load your videos" action={<button type="button" className="mn-btn is-light" onClick={() => refetch()}>Try again</button>} />
        ) : videos.length === 0 ? (
          <MentorEmpty icon="video" title="No videos yet">Add a YouTube link or upload a lesson, and members can watch it in the library.</MentorEmpty>
        ) : (
          <ul className="mn-list">
            {videos.map((video) => {
              let thumb = video.thumbnail_url;
              if (!thumb && video.source_type === "youtube" && video.youtube_url) {
                const id = extractYouTubeId(video.youtube_url);
                if (id) thumb = getYouTubeThumbnail(id);
              }
              return (
                <li key={video.id} className="mn-row">
                  <span className="mn-thumb">
                    {thumb ? <img src={thumb} alt="" loading="lazy" /> : <LansaIcon name="video" size={24} />}
                    {video.duration_seconds ? <time>{formatDuration(video.duration_seconds)}</time> : null}
                  </span>
                  <div className="mn-row-body">
                    <p className="mn-row-title">{video.title}</p>
                    <div className="mn-row-meta">
                      <MentorPill tone={video.is_published ? "lagoon" : undefined}>{video.is_published ? "Visible" : "Draft"}</MentorPill>
                      <span>{video.source_type === "youtube" ? "YouTube" : "Uploaded"}</span>
                    </div>
                  </div>
                  <div className="mn-row-actions">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <button type="button" className="mn-icon is-danger" aria-label={`Delete ${video.title}`}><LansaIcon name="delete" size={20} /></button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete this video?</AlertDialogTitle>
                          <AlertDialogDescription>"{video.title}" will be removed from the library. This cannot be undone.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => deleteVideo.mutate(video.id)} className="bg-destructive text-destructive-foreground">Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </MentorPanel>
    </>
  );
}
