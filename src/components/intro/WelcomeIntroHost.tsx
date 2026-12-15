import { lazy, Suspense, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useUnifiedAuth } from "@/contexts/UnifiedAuthProvider";
import { clearIntroPending, introStep, markIntroPending, markIntroSeen, readIntroPending, readIntroSeen } from "./welcomeIntroModel";

const WelcomeIntro = lazy(() => import("./WelcomeIntro"));

/**
 * Welcomes a brand-new member once, right after they finish setting up their account
 * and before they start using the app. Never sits in front of log in or sign up.
 */
export function WelcomeIntroHost() {
  const { session, loading, hasCompletedOnboarding, isPasswordRecovery } = useUnifiedAuth();
  const { pathname } = useLocation();
  const userId = session?.user?.id;
  const [openFor, setOpenFor] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) { setOpenFor(null); return; }
    const step = introStep({
      signedIn: true, accountLoaded: !loading, setupDone: hasCompletedOnboarding,
      pending: readIntroPending(userId), seen: readIntroSeen(userId), pathname, recovering: isPasswordRecovery,
    });
    if (step === "remember") markIntroPending(userId);
    else if (step === "show") setOpenFor(userId);
  }, [userId, loading, hasCompletedOnboarding, pathname, isPasswordRecovery]);

  if (!userId || openFor !== userId) return null;

  const close = () => { markIntroSeen(userId); clearIntroPending(userId); setOpenFor(null); };
  return (
    <Suspense fallback={<div className="wi" data-tone="night" />}>
      <WelcomeIntro onDone={close} />
    </Suspense>
  );
}
