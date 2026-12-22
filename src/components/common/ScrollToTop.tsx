import { useEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/** Opens every new page at the top; keeps browser back/forward position and #anchor links. */
export function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const navType = useNavigationType();
  const previousPath = useRef(pathname);
  useEffect(() => {
    const changedPage = previousPath.current !== pathname;
    previousPath.current = pathname;
    // Query-only actions, tabs and their cleanup must not reset the current page.
    if (!changedPage || navType === "POP" || hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname, hash, navType]);
  return null;
}
