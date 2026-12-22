import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/UnifiedAuthProvider";
import { toast } from "sonner";
import { QRCodeModal } from "@/components/modals/QRCodeModal";
import { PROFILE_QR_ACTION } from "@/utils/profileQr";

/**
 * Reads `?action=<step.key>` from the URL when the Profile page loads.
 * - Waits for an editor to acknowledge `lansa:profile-action` before clearing it.
 * - Handles two special cases inline (no editor listener needed):
 *     - `visibility_on`   → flips user_profiles.visible_to_employers
 *     - `onboarding_done` → routes to /onboarding
 * - Strips the query param afterwards so it does not re-fire.
 */
export function ProfileActionRouter() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const handled = useRef<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const action = params.get("action");
    // Forget the last handled action once the URL is clean, so tapping the same step again reopens its editor.
    if (!action) { handled.current = null; return; }
    // QR sharing owns its URL until dismissed; do not treat it as a content editor.
    if (action === PROFILE_QR_ACTION) return;
    if (handled.current === action) return;

    const clearParam = () => {
      params.delete("action");
      const next = params.toString();
      navigate(
        { pathname: location.pathname, search: next ? `?${next}` : "" },
        { replace: true }
      );
    };

    // Special: onboarding, go to /onboarding immediately.
    if (action === "onboarding_done") {
      handled.current = action;
      clearParam();
      navigate("/onboarding");
      return;
    }

    // Special: visibility, flip the flag, toast, do not dispatch.
    if (action === "visibility_on") {
      if (!user?.id) return;
      handled.current = action;
      (async () => {
        if (!user?.id) return;
        const { error } = await supabase
          .from("user_profiles")
          .update({ visible_to_employers: true })
          .eq("user_id", user.id);
        if (error) {
          toast.error("Could not update visibility. Please try again.");
        } else {
          toast.success("You're now visible to employers.");
        }
      })();
      clearParam();
      return;
    }

    // Do not consume a deep link before its editor exists (loading or Preview).
    // Readiness events cover newly mounted editors; the first frame covers existing ones.
    const tryOpen = () => {
      if (handled.current === action) return;
      const event = new CustomEvent("lansa:profile-action", { detail: { key: action }, cancelable: true });
      window.dispatchEvent(event);
      if (!event.defaultPrevented) return;
      handled.current = action;
      clearParam();
    };
    window.addEventListener("lansa:profile-action-ready", tryOpen);
    const raf = requestAnimationFrame(tryOpen);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("lansa:profile-action-ready", tryOpen);
    };
  }, [location.search, location.pathname, navigate, user?.id]);

  const qrOpen = new URLSearchParams(location.search).get("action") === PROFILE_QR_ACTION;
  return <QRCodeModal isOpen={qrOpen} onClose={() => {
    const params = new URLSearchParams(location.search);
    params.delete("action");
    navigate({ pathname: location.pathname, search: params.toString() }, { replace: true });
  }} />;
}