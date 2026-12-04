import { useState } from "react";
import { initials } from "./careerFeedModel";

export function FeedAvatar({ name, photo }: { name?: string | null; photo?: string | null }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  return <span className="sk-avatar" aria-hidden="true">
    {photo && failedUrl !== photo ? <img src={photo} alt="" onError={() => setFailedUrl(photo)} /> : initials(name)}
  </span>;
}