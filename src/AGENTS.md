# Loading performance
- App.tsx loads secondary pages (and AdminLayout, CoachLauncher) with React.lazy under one Suspense so the first download stays small. Seeker Dashboard stays eagerly imported because it is the login destination and must never wait on a secondary download; DefaultRoute lazy-loads only the public home.
- Client services read the signed-in user with getSessionUser (lib/auth/sessionUser), not auth.getUser(), which costs a server roundtrip per call; RLS still enforces access. Keep auth.getUser() only where the server must confirm the account (password recovery, onboarding identity).
- useUnreadChatCount is one shared store and one realtime channel per user; never open a per-component channel for a badge.
- OrganizationProvider reads and subscribes only when the account is not a job seeker or mentor; notificationService shares one short-lived user_type read across its list/badge reads.
- Ship photos as .webp (about 1600px wide); multi-megabyte PNGs slow the public pages.

# Vacancy deck order
- The phone Jobs deck order comes only from orderDeckForVisit in jobSwipeDeckModel (tested) fed by savedJobsService.getJobSwipeHistory; the page waits for that history before showing cards so the order never changes mid-visit.

# Candidate discovery
- Desktop and phone use discoveryService -> discover_candidates (SECURITY INVOKER, authenticated only) for eligibility, skill matching, swipe exclusions, bounded results and exam sectors; never fetch entire candidate/certification tables to filter in the browser, so requests stay small and existing RLS remains authoritative.

# Temporary notices
- Both toast systems use the shared `.lansa-notice*` presentation with safe-area top placement and visible dismiss controls, so phone notifications never occupy the bottom navigation.

# Mobile admin entry
- SeekerMenu, EmployerCompanyHub and MentorShell reuse AdminAccessButton with UnifiedAuthProvider's existing account check; keep /admin Guard and server policies authoritative so menu visibility never grants access or adds account queries.

# Welcome intro
- WelcomeIntroHost (inside BrowserRouter) opens WelcomeIntro once per member and journey: introFor in welcomeIntroModel (tested) returns "event" on a first-RSVP landing (/e/:slug/card?welcome=1) and "general" for any set-up member on an app screen, never on auth, setup, event, recovery or admin paths; seen flags are per-user localStorage.
- General screens are chosen by account type through introSlides; each screen has its own picture key in OBJECT_ART, so adding a screen means adding a new asset, never sharing one.
- Intro screens advance only through SlideToContinue (drag past the threshold, or keyboard); its shared progress value drives the floating artwork, so keep new intro art inside IntroArt.
