import { useState } from "react";
import { initials } from "./careerFeedModel";

/** One avatar rule for people: show their photo when one exists and loads, otherwise their initials. */
export function FeedAvatar({ name, photo, size = "md" }: { name?: string | null; photo?: string | null; size?: "sm" | "md" }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  return <span className={`sk-avatar${size === "sm" ? " sk-avatar-sm" : ""}`} aria-hidden="true">
    {photo && failedUrl !== photo ? <img src={photo} alt="" onError={() => setFailedUrl(photo)} /> : initials(name)}
  </span>;
}
