# Roadmap
## CV import during seeker setup
- [x] Recognize accepted CV details and enable the main Continue action without duplicate manual entry.
- [x] Remember acceptance on the account setup draft and distinguish acceptance from skipping or analysis.
- [x] Verify phone/desktop imports, skips, resumed setup, existing education, and new manual entries; run regression tests.

## "Lansa got a new look" newsletter
- [x] Newsletter email with nine photo visuals, audience badges, single, two and three column sections and a "See all the changes" button.
- [x] Newsletter unsubscribe: signed link in the footer and one-click inbox headers, opt-out page that works signed out, and sending to members locked to recorded opt-ins that have not unsubscribed.
- [ ] Decide how members agree to newsletters (blocked: needs the owner's choice of where and with what wording; until then only "Send me a test" can send).
- [ ] Publish so lansa.online/unsubscribe is live before any newsletter goes to members (blocked: publishing is the owner's call).
- [x] Public /whats-new page listing every change with audience filters.
- [x] Admin > Updates: preview, send me a test, send to all users (never twice to the same person).
- [ ] Owner sends a test, approves the wording, then sends to all users (waits on owner).

## Emails
- [x] One new design for every email (logo, painted banner, confetti, pill button) across notification, team, reminder, progress, product news and event pass emails.
- [x] Match and interest emails always name the other side (employers by company); no blank names.
- [x] Only the person who was waiting gets the "accepted" email; progress emails follow the account type; the sender reads recipients from the database.
- [ ] See a real match email arrive in an inbox (blocked: needs a real match between two live accounts).
- [ ] Decide whether new chat messages and connection requests should send emails (nothing creates those notices today, so those two emails never go out).

## Mobile admin access
- [x] Add an existing-permissions-only Admin entry to seeker, employer and mentor mobile navigation.
- [x] Verify all three mobile entries open /admin with isolated account responses; non-admin entries stay hidden and all six regression tests pass.
- [ ] Verify with a live signed-in admin account (blocked: user-managed Supabase cannot provide a sandbox session).

## Password reset
- [ ] Resolve the reported auth-email sending cap (blocked: SMTP and auth rate limits are managed in the owner's Supabase dashboard).
- [x] Clarify email-limit errors and verify recovery and signed-in password-change behavior with isolated phone/desktop requests and regression tests.
- [ ] Verify a real reset email and password change (blocked: email cap and no sandbox session for user-managed Supabase).

- [x] Replace the older shared beveled buttons and header actions with theme-aware black/white pills and an optional blue treatment.
- [x] Verify updated header buttons on desktop and phone, including signup and sign-in navigation.
- [x] Modernize notifications with a compact phone header, activity/unread/update filters, grouped history, and working read/delete actions.
- [x] Verify notification presentation and actions with isolated phone/desktop data and regression tests.
- [ ] Verify notification history with live signed-in data (blocked: user-managed Supabase cannot provide a sandbox session).
- [x] Restyle event listing cards with top photos, organizer marks, and spacious details; verified phone/desktop with isolated event data.
- [x] Connect mobile Digital card entries to the shared QR generator and phone drawer; verify generation, download, copy, and dismissal with isolated phone/desktop data.
- [ ] Verify profile QR sharing with live signed-in data (blocked: user-managed Supabase cannot provide a sandbox session).
- [x] Clear next step for new and returning seekers (Home)
- [x] Warm tropical supporting colors (mango, coral pink, lagoon teal)
- [x] LANSA custom reusable icon set, applied to seeker nav/home/headers
- [x] Consistent screen header spacing
- [x] Polish seeker Feed cards, header, and post entry using Mobbin references
- [x] Add secure picture posts with square, portrait, and landscape framing and author photos
- [x] Verify crop exports, posting service regression tests, and phone/desktop component layouts
- [ ] Verify live signed-in publishing and read-back (blocked: this user-managed Supabase project cannot provide a sandbox session)
- [x] Replace legacy profile resume actions with the main Resume Builder across phone and desktop

## Event discovery improvements
- [x] Route connection scanning through Events with event-only guidance.
- [x] Show registered invitation events separately from open discovery and clarify pass navigation.
- [x] Clarify organizer invitation-link versus public discovery settings at creation and editing.
- [x] Verify isolated phone/desktop navigation and visibility tests; owner confirmed forwarded invitation links can RSVP.
- [ ] Verify live signed-in personal event reads and organizer creation/editing (blocked: no sandbox session for user-managed Supabase).

## Vacancy swiper
- [x] Make Undo restore the exact latest vacancy in the visible deck and persist the deletion safely.
- [x] Let passed vacancies return on later visits while keeping saved vacancies out of the discovery deck.
- [x] Each visit shows new vacancies first, then skipped ones (oldest skip first); applied vacancies stay out.
- [x] Verify Undo, final-card recovery, later-visit refilling and repeat saves with isolated phone data.
- [ ] Verify with a live signed-in account (blocked: user-managed Supabase cannot provide a sandbox session).

## Candidate discovery polish
- [x] Enlarge the real profile photo and place certification seals without covering identity text.
- [x] Rebuild profile details, honest empty states and premium decision controls.
- [x] Verify photo viewing, all three decision callbacks, disabled controls, seal placement and responsive layouts with isolated data.
- [ ] Verify AI insight expansion with a signed-in employer (blocked: user-managed Supabase cannot provide a sandbox session).
- [ ] Verify signed-in discovery and persisted interest (blocked: user-managed Supabase cannot provide a sandbox session).

## Resources library
- [x] One library at /resources: search, type/industry/situation filters, "Recommended by LANSA" shelf, mentor documents and videos beside it (checked with example data, phone and desktop)
- [x] Mentor document sharing (My Documents) with plan limits Free 1 / Starter 3 / Pro unlimited
- [ ] Verify a real mentor upload, download and plan limit signed in (blocked: user-managed Supabase cannot provide a sandbox session)

## Seeker phone navigation
- [x] Smart centre button opening Everything in LANSA, grouped menu, Feed moved into the menu (checked on a test copy at phone size)
- [ ] Verify the new bar signed in on a real phone (blocked: user-managed Supabase cannot provide a sandbox session)

## Profile edit page in the public-profile look
- [x] Phone Preview shows the public page layout (shared ProfileDocument; checked with example data)
- [x] Phone and computer Edit: large photo, thin/bold name, certification badges, flat editable sections (checked with example data)
- [ ] Verify photo upload and saving each field signed in (blocked: user-managed Supabase cannot provide a sandbox session)

## LANSA AI coach
- [x] Storage: one saved conversation per member, 15 replies a day (Curaçao day), anonymous topic counts
- [x] Coach function: own-data-only snapshot, curated prompt, structured replies (profile fields, action buttons, tips); real replies checked with an example profile
- [x] Chat screen with counter, tuck-away button and Everything in LANSA entry (checked with example data, phone and computer)
- [x] Stop repeated questions and near-identical replies after the member has answered; enforce forward progress server-side.
- [x] Verify the recorded headline exchange, repeated-reply recovery and clarification limit with regression tests and real model replies.
- [x] Discover today's available models and bring the coach onto the best current Responses model.
- [x] Deepen the coach's private multi-step reasoning and continuity without weakening member confirmation, privacy or the 15-reply daily limit.
- [x] Verify complex conversations and model behavior with regression tests and real model replies.
- [ ] Verify a real signed-in conversation, saving a suggestion and the daily limit (blocked: user-managed Supabase cannot provide a sandbox session)

## Candidate dossier and coach signals
- [x] Coach notes fixed "how they approach work" labels (never chat text); also sees which job categories employers are hiring for
- [x] Candidate dossier + employer context feed the match insight, reused until either side changes (rules tested; real replies checked with an example person)
- [ ] Verify a signed-in employer opening a candidate's insight twice (blocked: user-managed Supabase cannot provide a sandbox session)
- [ ] Later: sort the candidate deck by dossier tags against open jobs; show "how they approach work" highlights on candidate cards

## Admin environment revamp
- [x] Correct data sources: admin-only overview and list summaries, admin read access for segment emails, member actions, account type and certification; nightly segment counts
- [x] New admin shell (grouped navigation, Back to app, phone menu) and shared admin look
- [x] Rebuild Home, Organizations, Payments and Settings on the corrected numbers; fix Members certified, account type and last seen
- [x] Finish Analytics, History, Handbook and Support (member lookup + needs-attention lists; no inbox by owner's choice)
- [x] CSV exports for members, organizations, jobs, applications, certification exams, payments, events, pass emails and segment history (checked with example data, phone and desktop)
- [ ] Verify the admin area signed in with live data (blocked: user-managed Supabase cannot provide a sandbox session)

## Pricing page revamp
- [x] New Pricing page with five new pictures (none reused), the confetti as a reusable brand pattern, and interactive tools: free bill for job seekers, employer plan picker, mentor plan finder, certification seal picker
- [x] Mentors tab with Free, Starter (XCG 30) and Pro (XCG 75), by owner's choice

## Mentor environment revamp
- [x] Mentor setup rebuilt as the shared step-by-step flow with its own picture
- [x] Mentor dashboard rebuilt: own menu, Home with next step and real counts, Videos, Documents, Profile, Plan, teal mentor accent
- [x] Mentors can no longer approve themselves or take a paid plan without paying
- [ ] Paying for Starter or Pro does not yet switch the plan automatically (waits on owner: decide whether to build automatic activation)
- [ ] Member library (/content) still uses the older top bar for mentors

## Speed and load reduction
- [x] Fix the reported endless post-login loader by keeping seeker Home in the signed-in shell and verifying arrival with an isolated member session
- [x] Each secondary screen downloads only when opened (first download cut from about 8 MB to under 1 MB); home and share-card pictures shrunk from about 14 MB to under 1 MB
- [x] Removed repeated account checks from chat, notifications, updates, jobs, events and activity tracking
- [x] One shared live connection for the unread-chat badge; company data skipped for job seekers and mentors
- [x] Database index for profile reminders: already in place, nothing to add
- [ ] Verify signed-in badges and employer company loading with a live account (blocked: user-managed Supabase cannot provide a sandbox session)
- [x] Move candidate discovery filtering, prior-decision exclusion and exam sectors into one database search; database rules and four app tests passed, existing permissions unchanged.
- [ ] Verify the new search with a live signed-in employer on phone and desktop (blocked: user-managed Supabase cannot provide a sandbox session).
- [ ] Later: split the certification screen's certificate maker (1.5 MB) from the exam

## Logo animation
- [x] Animated LANSA mark as a downloadable video (owner's choice): the arrow launches upward and the dot turns it into a person

## Friendly notifications
- [x] Move both temporary message systems to safe-area top placement, use compact dismissible notices, and soften Home welcome/profile reminders.
- [x] Verify both notice styles and dismissal on phone and desktop with isolated messages; build passes.
- [ ] Verify automatic login reminders with a live account (blocked: user-managed Supabase cannot provide a sandbox session).


## Welcome intro (new look campaign)
- [x] Three branded welcome screens before sign-in and sign-up, shown once per device, with slide-to-continue and floating pictures; checked on phone and desktop sizes
- [x] Last screen's button continues to sign up or log in (owner's choice)
- [x] Moved: welcome screens now appear once right after a new member finishes setup, never in front of log in or sign up
- [x] Split into two journeys: event screens after a first RSVP; new LANSA screens per account type (job seeker, employer, mentor) for every set-up member, new and returning

## CV import presentation
- [x] Clean shared CV import drawer and upload area; one title, three-step progression and LANSA confetti loader.
- [x] Shared processing display without timer-generated completion claims; verified upload/file removal and processing presentation on phone and desktop with isolated checks.

## CV About me import
- [x] Recognize differently titled personal introductions without inventing content; six real vision checks passed.
- [x] Add independent About me review and selection, preserving it through both import paths.
- [x] Verify extraction, selection and About me persistence with 20 regression tests; both real review screens exercised on phone and desktop with isolated data.

## Profile action shortcuts
- [x] Ensure shortcuts wait for their editor, open and focus the exact section without resetting the page; Home completion shortcuts carry the same action.
- [x] Verify repeated actions, delayed mounting, Preview entry and phone/desktop navigation with isolated profile data.
- [ ] Verify with a live signed-in member (blocked: user-managed Supabase cannot provide a sandbox session).
