import { lazy, Suspense, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/UnifiedAuthProvider";
import { markIntroSeen, readIntroSeen, shouldShowIntro } from "./welcomeIntroModel";

const WelcomeIntro = lazy(() => import("./WelcomeIntro"));

/** Wraps the sign-in and sign-up screens: first-time visitors on this device get the welcome intro first. */
export function IntroGate({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(() => shouldShowIntro({ seen: readIntroSeen(), signedIn: false, search: location.search, hash: location.hash }));

  if (!open || user) return <>{children}</>;

  const close = () => { markIntroSeen(); setOpen(false); };
  return (
    <Suspense fallback={<div className="wi" data-tone="night" />}>
      <WelcomeIntro onDone={close} onLogin={() => { close(); if (location.pathname !== "/login") navigate("/login"); }} />
    </Suspense>
  );
}
