import { useSyncExternalStore } from "react";

/** One open/closed switch for the coach so the floating button and the menu open the same chat. */
let open = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
export const openCoach = () => { open = true; emit(); };
export const closeCoach = () => { open = false; emit(); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useCoachOpen = () => useSyncExternalStore(subscribe, () => open, () => false);
