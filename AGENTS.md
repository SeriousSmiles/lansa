# Security architecture

- Start certification sessions through `start_certification_exam`, not browser-selected question IDs; the intentionally authenticated SECURITY DEFINER RPC checks caller identity and sector payment, assigns a bounded question subset, and uses a fixed search path.
- Keep exam composition server-side (MCQ-only until written questions are enabled there); otherwise browser flags can bypass question access controls.
- Profile image uploads use `profile-images/<user-id>/<filename>`; storage policies bind uploads and listings to their owner while existing public media links remain available.
- Enable RLS on internal chat email history; SECURITY DEFINER system triggers run with the required privileges without granting browser access.

# Dashboard presentation

- Use the shared DashboardActionBand and EmployerWorkspace for overview hierarchy across account types and device sizes; keep data access and hiring actions in their existing owners to avoid divergent behavior.
- Keep dashboard contrast, tinted surfaces, and shadows in global semantic tokens and the dashboard CTA button variant so seeker and employer overviews share a theme-aware visual hierarchy.

# Resume editor

- Profile resume entry points share ResumeBuilderButton or navigate directly to /profile/resume-editor; do not launch the legacy PDF dialog or designer, so all resume actions use one engine.

- Use one ResumeSnapshot for guided content edits, design, save/restore, preview, and export; do not expose the disconnected free-form canvas in this editor because it produces divergent output.
- Measure document blocks at physical paper size and render fixed-height paginated ResumeDocument sheets for both preview and printing; wait for fonts and images before signalling print readiness to prevent clipped exports.
- Keep page dimensions and bounded typography/margins in resumeDocumentModel with regression tests so personalization cannot change the physical paper or make body text unreadable.
# Mobile employer discovery
- Route mobile direct browse through the guarded employer dashboard and share MobileCandidateBrowser inside one safe-area shell; this keeps discovery, hiring tools, deep links and four fixed destinations consistent without duplicating candidate fetches.
- Keep mobile deck decisions gated through confirmed persistence and dismissal; target Undo by the returned pass ID and retain match presentation independently of the remaining deck to avoid duplicates, wrong restores and lost final-card matches.
- Offer only implemented skill filters in the mobile discovery sheet and opt into strict discovery errors on mobile; unsupported filters and failed reads must not masquerade as genuine empty results.
- Keep JobPostingWizard as the single owner of job creation; mobile completion callbacks only refresh results so one completed wizard cannot submit a second job.

# Employer environment
- Shared PortalPageShell uses employer DashboardLayout without seeker profile/AI drawers for employers; profile nudges check current user_answers identity before sending so seeker-only actions never leak through shared surfaces or stale completion snapshots.
- Use employerActivityModel for employer Home event eligibility; seeker-addressed interest alerts must never be relabelled as candidate interest, and self-match metadata must not be presented as a candidate match.
- Shared notification history, unread badges and recent activity use notificationReadQuery with the stored user type; server swipe alerts require an employer sender and seeker recipient, leaving historical records and permissions unchanged.
- get_received_employer_interest is intentionally authenticated SECURITY DEFINER with a fixed search path and auth.uid-bound recipient; it validates private sender roles without exposing user_answers or broadening existing table policies. Match emails are sent only by the notification pipeline, not the review drawer.
- Employer surfaces share the scoped .employer-theme tokens and .ee-* primitives (employerUi.tsx); restyle there rather than per screen so desktop and phone stay coordinated without changing the global theme.
- Phone employer navigation is five fixed tabs (Discover, Jobs, Inbox, Home, Company) driven by ?tab= with legacy aliases; /organization/settings?section= is the single owner of team settings on every device.
- Keep the job-applications sheet mounted while it closes; unmounting an open Radix sheet leaves the page unclickable.

# Seeker environment
- Seeker screens wrap in .seeker-theme (same tokens and .ee-* primitives as employers, seeker-only .sk-*); below lg they render native phone layouts (SeekerMobileHome, NativeProfileLayout) while desktop keeps PortalPageShell layouts.
- Seeker nav below lg: four tabs around a centre button opening SeekerMenu; seekerNavModel (tested) maps every path to one slot.
- The professional feed is member-authored only (career_posts, private career_post_bookmarks); validation lives in both careerFeedModel and the prepare_career_post trigger, which snapshots only author name and title, so keep them in sync. Photos use private owner-bound career-post-images, persisted center crops and framing, and batched signed reads; the intentionally authenticated career_author_photos RPC returns only existing authors' photos, never wider profile data.

# Public home hero
- Home hero copy, name pairs and business marks live in homeHeroContent.ts with local assets only; swap a mark by editing one entry so the animated layout never changes.

# Onboarding
- /signup and /onboarding share the carousel primitives in src/components/onboarding/carousel; step order, resume, swipe and validation rules live in onboardingFlowModel (tested) so flows stay consistent.
- CarouselFrame's stage owns the desktop form/preview columns; keep the sliding form card single-column because the persistent preview is its sibling, not its child.
- Onboarding drafts are non-sensitive, user-scoped `user_answers.onboarding_inputs` with flow_version 2; step values save straight to user_profiles/organizations, and an open v2 draft blocks the legacy career_path auto-complete.
- A company name is used once: companyNameCheck/canContinueWithName in onboardingFlowModel (tested) gate the name step and create_organization_with_owner refuses the same normalized name; change both together. A taken name offers the join request for that company instead.
- Country fields use common/CountryPicker (lib/geo/countries, Caribbean first, stores the name) rather than free text, so stored spellings stay consistent.
- Finish only through markOnboardingComplete then refreshUserState; company creation reuses a recorded/owned org and join requests treat "already pending" as success, so retries never duplicate.
- Editing a vacancy goes only through JobEditForm + jobPostingService.saveJobEdits (update by id and organization, changed fields only, throws, never inserts); JobPostingWizard stays create-only because it flattens structured fields.
- Phone and desktop job lists both read job_listings_v2 by the active organization_id so edit/close controls only ever target the current company's jobs.

# Illustrations
- Painted people-first art lives in src/assets/illustrations (webp) and is used only through components/common/Illustration (Illustration, IllustratedEmpty, EmployerEmpty art prop) so empty states stay consistent.
- Route changes scroll to top via ScrollToTop in App.tsx (not on back/forward or #hash links).
- Certification exams are temporarily free: start_certification_exam skips the payment check and the hub opens exams directly; restore both together when fees return.

# Event campaigns (/e/:slug)
- Event rules (privacy, RPCs, drafts, outbox, metrics, branding) live in src/lib/events/AGENTS.md; read it before changing any event page, function or migration.
- Event-to-app actions use UnifiedAuth completion and role-home routing, never RSVP roles; card editing stays behind an explicit control so showing a contact card stays focused.
- Scope pass-page spacing and account-control styles through EventShell's className hook so invitation, scanner and contact-card layouts remain unchanged.
- Seeker phone Home (SeekerMobileHome) shows only real counts via useSeekerHomeStats (unknown reads render "–", never 0) and journey milestones from seekerHomeModel (tested); secondary destinations live in SEEKER_MENU, not extra tabs.

# Icons, palette and headers
- Seeker/employer phone icons come from components/common/LansaIcon (duotone line + accent dot, colored by --li-tint/--li-accent); add new glyphs there instead of mixing in raw icon packs on branded surfaces.
- Supporting colors are tokens --lansa-mango/-coral/-lagoon (with -ink variants) in index.css; use them as tints and accents so screens stay light without new hard-coded hues.
- Phone screen headers share one rule (safe area + 56px bar, 16px gutter, 22px title) in index.css for .ee-header and .sk-home-bar; never add per-screen header padding.
- The seeker "next step" is chosen only by nextStepFor in seekerHomeModel (tested), so new and returning members always see one journey-ordered action.

# Loading performance
- Personal blueprints share in-flight work by user ID, save only the card column, and show a labeled unsaved profile-based plan when AI fails; viewing a card must never complete onboarding or trap browser Back.
- UnifiedAuthProvider runs its account checks once per signed-in user (one parallel batch); token refreshes/tab-focus re-sign-ins for the same user only update the session, and a localStorage snapshot (no tokens) renders returning visits instantly while it refreshes. Reuse its certification/role state instead of re-querying per screen.
- Per-user screen data (e.g. profile-completion) goes through TanStack Query with a user-scoped key listed in PRIVATE_EVENT_QUERY_ROOTS so revisits are instant and account switches clear it.

# Avatars
- Show a person's photo or company logo when one exists; initials or an icon only when missing or failed. Notification surfaces resolve senders via hooks/useNotificationPerson.

# Profile QR sharing
- Digital card entries use PROFILE_QR_DESTINATION or open QRCodeModal directly, never /card (career blueprint); the shared generator uses primary-domain profile URLs and a bottom drawer so phone and desktop exports stay aligned.
- Notification history: user-scoped queries, one page scroll.

# Certification seals
- Show certification only via common/CertSeals + certSealModel (tested): one seal per passed exam, none otherwise.
- Also: AGENTS.md in dashboard/employer, components/{resources,coach,admin,common,mentor}, lib/{matching,pricing}.
