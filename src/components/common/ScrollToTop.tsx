import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/** Opens every new page at the top; keeps browser back/forward position and #anchor links. */
export function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const navType = useNavigationType();
  useEffect(() => {
    if (navType === "POP" || hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname, hash, navType]);
  return null;
}
