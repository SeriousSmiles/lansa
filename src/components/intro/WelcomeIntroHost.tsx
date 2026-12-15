import { lazy, Suspense, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useUnifiedAuth } from "@/contexts/UnifiedAuthProvider";
import { introFor, introSlides, markIntroSeen, readIntroSeen, type IntroKind } from "./welcomeIntroModel";

const WelcomeIntro = lazy(() => import("./WelcomeIntro"));

/**
 * Opens a welcome once per member and journey: the event screens right after a first RSVP,
 * and the screens about LANSA itself for every member whose account is set up.
 * Never sits in front of log in or sign up.
 */
export function WelcomeIntroHost() {
  const { session, loading, hasCompletedOnboarding, isPasswordRecovery, userType } = useUnifiedAuth();
  const { pathname, search } = useLocation();
  const userId = session?.user?.id;
  const [open, setOpen] = useState<{ userId: string; kind: IntroKind } | null>(null);

  useEffect(() => {
    if (!userId) { setOpen(null); return; }
    if (open?.userId === userId) return;
    const kind = introFor({
      signedIn: true, accountLoaded: !loading, setupDone: hasCompletedOnboarding,
      seenGeneral: readIntroSeen("general", userId), seenEvent: readIntroSeen("event", userId),
      pathname, search, recovering: isPasswordRecovery,
    });
    if (kind !== "none") setOpen({ userId, kind });
  }, [userId, loading, hasCompletedOnboarding, pathname, search, isPasswordRecovery, open]);

  if (!userId || open?.userId !== userId) return null;

  const { kind } = open;
  const slides = introSlides(kind, userType);
  const close = () => { markIntroSeen(kind, userId); setOpen(null); };
  return (
    <Suspense fallback={<div className="wi" data-tone={slides[0].tone} />}>
      <WelcomeIntro slides={slides} onDone={close} />
    </Suspense>
  );
}
