import { useEffect, useLayoutEffect, useRef } from "react";

/** Editors acknowledge an action only once mounted, then reveal their opened form. */
export function useProfileActionListener(key: string, handler: () => void) {
  const latestHandler = useRef(handler);
  latestHandler.current = handler;
  const frame = useRef(0);
  const pendingFocus = useRef(false);
  const reveal = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      if (!pendingFocus.current) return;
      const anchors = Array.from(document.querySelectorAll<HTMLElement>("[data-completion-step]"));
      const anchor = anchors.reverse().find(el => el.dataset.completionStep?.split(/\s+/).includes(key) && el.getClientRects().length);
      if (!anchor) return;
      // Dialogs own focus and scrolling when this action opens one (e.g. photo).
      if (document.querySelector('[role="dialog"]')) { pendingFocus.current = false; return; }
      const input = anchor.querySelector<HTMLElement>('input:not([type="hidden"]), textarea');
      if (!input) return; // A mount-time action may not have committed its form yet.
      pendingFocus.current = false;
      input.focus({ preventScroll: true });
      input.scrollIntoView({ behavior: "instant", block: "center" });
    });
  };
  // Recheck after the editor's state change commits, rather than guessing a delay.
  useLayoutEffect(() => { if (pendingFocus.current) reveal(); });
  useEffect(() => {
    const onAction = (e: Event) => {
      const detail = (e as CustomEvent<{ key?: string }>).detail;
      if (detail?.key !== key) return;
      e.preventDefault(); // Tell the router that the editor received the action.
      pendingFocus.current = true;
      latestHandler.current();
      reveal();
    };
    window.addEventListener("lansa:profile-action", onAction);
    window.dispatchEvent(new CustomEvent("lansa:profile-action-ready"));
    return () => {
      cancelAnimationFrame(frame.current);
      pendingFocus.current = false;
      window.removeEventListener("lansa:profile-action", onAction);
    };
  }, [key]);
}
