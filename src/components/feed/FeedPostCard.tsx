import { LansaIcon } from "@/components/common/LansaIcon";
import { Button } from "@/components/ui/button";
import { FeedAvatar } from "./FeedAvatar";
import { toast } from "sonner";
import { formatDistanceToNowStrict } from "date-fns";
import type { CareerPost } from "@/services/careerFeedService";
import { categoryLabel, linkHost } from "./careerFeedModel";

function when(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "recently" : `${formatDistanceToNowStrict(d)} ago`;
}

interface Props {
  post: CareerPost;
  saved: boolean;
  isOwner: boolean;
  busy?: boolean;
  expanded?: boolean;
  selected?: boolean;
  onOpen?: () => void;
  onToggleSave: () => void;
  onDelete?: () => void;
}

export function FeedPostCard({ post, saved, isOwner, busy, expanded, selected, onOpen, onToggleSave, onDelete }: Props) {
  const name = post.author_name || "LANSA member";
  const share = async () => {
    const url = `https://lansa.online/feed/${post.id}`;
    try {
      if (navigator.share) await navigator.share({ title: post.title || `An update from ${name}`, url });
      else { await navigator.clipboard.writeText(url); toast.success("Post link copied."); }
    } catch (error) { if (!(error instanceof DOMException && error.name === "AbortError")) toast.error("Couldn't share this post. Try again."); }
  };
  return (
    <article className={`sk-post ee-fade sk-post-${post.category} ${selected ? "is-selected" : ""}`} aria-labelledby={`post-${post.id}-author`}>
      <header className="sk-post-head">
        <FeedAvatar name={post.author_name} photo={post.author_photo} sectors={post.author_sectors} />
        <span className="min-w-0 flex-1">
          <span id={`post-${post.id}-author`} className="sk-post-author">{name}{isOwner && <span className="sk-you">You</span>}</span>
          {post.author_title && <span className="sk-post-meta">{post.author_title}</span>}
          <span className="sk-post-time">{when(post.created_at)}</span>
        </span>
      </header>
      <span className="sk-post-category"><LansaIcon name={post.category === "milestone" ? "certified" : post.category === "learning" ? "learn" : post.category === "work_sample" ? "image" : "feed"} size={16} />{categoryLabel(post.category)}</span>

      {onOpen && !expanded ? (
        <Button variant="ghost" type="button" className="sk-post-open !h-auto !p-0 hover:bg-transparent" onClick={onOpen} aria-label={`Open ${post.title || "update"} by ${name}`}>
          {post.title && <span className="sk-post-title">{post.title}</span>}
          <span className="sk-post-body is-clamped">{post.body}</span>
        </Button>
      ) : (
        <div className="sk-post-open">
          {post.title && <h2 className="sk-post-title">{post.title}</h2>}
          <p className="sk-post-body">{post.body}</p>
        </div>
      )}

      {post.image_path && (post.image_url ? <div className={`sk-post-media is-${post.image_ratio || "square"}`}><img src={post.image_url} alt={post.title || `Picture shared by ${name}`} loading="lazy" onError={(e) => { e.currentTarget.hidden = true; }} /></div> : <p className="text-sm text-muted-foreground">Picture unavailable. Refresh to try again.</p>)}

      {post.work_url && (
        <a className="sk-work" href={post.work_url} target="_blank" rel="noopener noreferrer nofollow">
          <span className="sk-work-icon" aria-hidden><LansaIcon name="link" size={18} /></span>
          <span className="min-w-0 flex-1">
            <span className="sk-work-title">{post.title || "View work"}</span>
            <span className="sk-work-host">{linkHost(post.work_url)}</span>
          </span>
        </a>
      )}

      <footer className="sk-post-actions">
        <Button variant="ghost" type="button" className="sk-action" aria-pressed={saved} disabled={busy} onClick={onToggleSave}>
          <LansaIcon name={saved ? "check" : "saved"} size={19} />
          {saved ? "Saved" : "Save"}
        </Button>
        <Button variant="ghost" type="button" className="sk-action" onClick={share}><LansaIcon name="share" size={19} />Share</Button>
        {isOwner && onDelete && (
          <Button variant="ghost" type="button" className="sk-action is-danger !px-2" aria-label="Delete post" title="Delete post" disabled={busy} onClick={onDelete}>
            <LansaIcon name="delete" size={19} />
          </Button>
        )}
      </footer>
    </article>
  );
}
