# Loading performance
- App.tsx loads every page (and AdminLayout, CoachLauncher) with React.lazy under one Suspense; add new pages the same way so the first download stays small. DefaultRoute lazy-loads the public home for the same reason.
- Client services read the signed-in user with getSessionUser (lib/auth/sessionUser), not auth.getUser(), which costs a server roundtrip per call; RLS still enforces access. Keep auth.getUser() only where the server must confirm the account (password recovery, onboarding identity).
- useUnreadChatCount is one shared store and one realtime channel per user; never open a per-component channel for a badge.
- OrganizationProvider reads and subscribes only when the account is not a job seeker or mentor; notificationService shares one short-lived user_type read across its list/badge reads.
- Ship photos as .webp (about 1600px wide); multi-megabyte PNGs slow the public pages.
