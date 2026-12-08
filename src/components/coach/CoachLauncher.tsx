import { useState } from "react";
import { useLocation } from "react-router-dom";
import { LansaIcon } from "@/components/common/LansaIcon";
import { useUnifiedAuth } from "@/contexts/UnifiedAuthProvider";
import { showCoachButtonOn } from "@/lib/coach/coachModel";
import { closeCoach, openCoach, useCoachOpen } from "@/lib/coach/coachStore";
import { CoachPanel } from "./CoachPanel";

const TUCK_KEY = "lansa.coach.tucked";
// Temporarily hide the floating entry; the Everything in LANSA entry stays available.
const SHOW_FLOATING_COACH = false;
const readTucked = () => { try { return localStorage.getItem(TUCK_KEY) === "1"; } catch { return false; } };

/** The coach's two parts: a button that can be tucked against the screen edge, and the chat itself. Seekers only. */
export function CoachLauncher() {
  const { user, userType, loading } = useUnifiedAuth();
  if (loading || !user?.id || userType !== "job_seeker") return null;
  return <CoachDock userId={user.id} />;
}

export function CoachDock({ userId }: { userId: string }) {
  const { pathname } = useLocation();
  const open = useCoachOpen();
  const [tucked, setTucked] = useState(readTucked);
  const tuck = (value: boolean) => { setTucked(value); try { localStorage.setItem(TUCK_KEY, value ? "1" : "0"); } catch { /* preference only */ } };

  return (
    <>
      {SHOW_FLOATING_COACH && showCoachButtonOn(pathname) && !open && (
        <div className="seeker-theme co-launch" data-tucked={tucked || undefined}>
          {tucked ? (
            <button type="button" className="co-launch-tab" onClick={() => tuck(false)} aria-label="Show the LANSA coach button">
              <LansaIcon name="chevron" size={16} />
            </button>
          ) : (
            <>
              <button type="button" className="co-launch-main" onClick={openCoach} aria-label="Open the LANSA coach">
                <LansaIcon name="coach" size={24} /><span>Coach</span>
              </button>
              <button type="button" className="co-launch-hide" onClick={() => tuck(true)} aria-label="Hide the coach button at the side">
                <LansaIcon name="chevron" size={16} />
              </button>
            </>
          )}
        </div>
      )}
      <CoachPanel open={open} onOpenChange={(o) => (o ? openCoach() : closeCoach())} userId={userId} />
    </>
  );
}
