# Security architecture

- Start certification sessions through `start_certification_exam`, not browser-selected question IDs; the intentionally authenticated SECURITY DEFINER RPC checks caller identity and sector payment, assigns a bounded question subset, and uses a fixed search path.
- Keep exam composition server-side (MCQ-only until written questions are enabled there); otherwise browser flags can bypass question access controls.
- Profile image uploads use `profile-images/<user-id>/<filename>`; storage policies bind uploads and listings to their owner while existing public media links remain available.
- Enable RLS on internal chat email history; SECURITY DEFINER system triggers run with the required privileges without granting browser access.

# Dashboard presentation

- Use the shared DashboardActionBand and EmployerWorkspace for overview hierarchy across account types and device sizes; keep data access and hiring actions in their existing owners to avoid divergent behavior.
- Keep dashboard contrast, tinted surfaces, and shadows in global semantic tokens and the dashboard CTA button variant so seeker and employer overviews share a theme-aware visual hierarchy.

# Resume editor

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
- Seeker navigation is five fixed tabs (Home, Feed, Jobs, Inbox, Profile) shown below lg; seekerNavModel maps every seeker path to exactly one tab.
- The professional feed is member-authored only (career_posts, private career_post_bookmarks); validation lives in both careerFeedModel and the prepare_career_post trigger, which also snapshots only author name and title, so keep them in sync.

# Public home hero
- Home hero copy, name pairs and business marks live in homeHeroContent.ts with local assets only; swap a mark by editing one entry so the animated layout never changes.

# Onboarding
- /signup and /onboarding share the carousel primitives in src/components/onboarding/carousel; step order, resume, swipe and validation rules live in onboardingFlowModel (tested) so flows stay consistent.
- CarouselFrame's stage owns the desktop form/preview columns; keep the sliding form card single-column because the persistent preview is its sibling, not its child.
- Onboarding drafts are non-sensitive, user-scoped `user_answers.onboarding_inputs` with flow_version 2; step values save straight to user_profiles/organizations, and an open v2 draft blocks the legacy career_path auto-complete.
- Finish only through markOnboardingComplete then refreshUserState; company creation reuses a recorded/owned org and join requests treat "already pending" as success, so retries never duplicate.
- Editing a vacancy goes only through JobEditForm + jobPostingService.saveJobEdits (update by id and organization, changed fields only, throws, never inserts); JobPostingWizard stays create-only because it flattens structured fields.
- Phone and desktop job lists both read job_listings_v2 by the active organization_id so edit/close controls only ever target the current company's jobs.

# Illustrations
- Painted people-first art lives in src/assets/illustrations (webp) and is used only through components/common/Illustration (Illustration, IllustratedEmpty, EmployerEmpty art prop) so empty states stay consistent.
- Route changes scroll to top via ScrollToTop in App.tsx (skips back/forward and #hash links) so new pages never open mid-scroll.
- Certification exams are temporarily free: start_certification_exam skips the payment check and the hub opens exams directly; restore both together when fees return.

# Event campaigns (/e/:slug)
- Event pages live in an event-scoped shell (EventShell, ev-* CSS) outside Guard/onboarding and seeker tabs; guests never get user_answers, roles or org memberships from registering.
- event_campaigns.slug is permanent (trigger-enforced) so printed QR links survive title/visual/question edits; is_published (page live) and listing_status (listed/unlisted) are independent.
- Question rules live in both src/lib/events/eventModel.ts (tested) and event_validate_questions/register_for_event; keep them in sync.
- register_for_event, event_check_in and get_event_host_name are intentionally callable SECURITY DEFINER RPCs: they bind to auth.uid(), require confirmed email / organizer membership (owner/admin/manager), or return only a public host name.
- Pass codes are server-generated opaque codes holding no personal data; QR images are rendered locally (browser qrcode, edge function npm:qrcode), never by third-party QR services.
- send-event-pass emails only the caller's own confirmed address; email_status on the registration is the queue/dedupe lock (pending/sending/sent/failed, stale sending retried after 2 min).
- Guest drafts persist in localStorage (owner email-bound; never adopted by a different signed-in account) and, for cross-device confirmation, in a private 7-day event_rsvp_drafts row; auth metadata holds only event_intent {slug, draft id} because long answers bloat JWT cookies. Only the confirmed same-email account can claim/discard it.
- EventIntentResolver (in App.tsx) and AuthCallback send a confirmed user with a valid-slug event_intent from auth-entry paths back to /e/:slug; the event page never overwrites an existing registration and clears the intent once the pass exists.
- Pass emails are an outbox on event_registrations: an insert trigger wakes send-event-pass in id-less drain mode (publishable key only), bounded 5 attempts with backoff; the event-pass-retry cron exists only while retries wait and the worker unschedules it. Recipient is always the owner's confirmed email.
- Event contact cards (event_contact_cards) and connections (event_connections) are written only via save_event_card / save_event_connection RPCs (authenticated SECURITY DEFINER, auth.uid-bound, same-event + explicit is_shared + no self + least/greatest unique pair); get_event_card, my_event_connections and organizer-only event_report likewise. Never add direct insert grants.
- Contact QR = vCard 3.0 (contactCard.ts, tested) with UID urn:lansa:event-card:<token> and URL /c/<token>; admission QR = pass code only. Scanners classify both and refuse the wrong kind, so the two are never interchangeable.
- /connections and /events use Guard auth only (no onboarding) and the LightPage frame so event guests can use them before career onboarding.
- Pass email HTML lives in supabase/functions/_shared/eventPassEmail.ts (schedule wording mirrors contactCard.ts eventSchedule); links always use https://lansa.online and Resend Idempotency-Key is event-pass-<registration id> so uncertain retries never double-send.
- Event schedule is event_date (local calendar date) + nullable start_time + time_note in the event timezone; show "time to be confirmed" rather than inventing an hour.
