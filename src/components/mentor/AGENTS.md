# Mentor environment
- Mentor screens wrap in `.mentor-theme` (shared tokens, lagoon accent) and use `mentorUi` + `.mn-*`; MentorShell is the one responsive shell (left menu from lg, five bottom tabs below) driven by ?tab=, so do not put mentors back in DashboardLayout.
- Tabs, next step, allowance, review copy and validation live in lib/mentor/mentorModel (tested); plan limits come from pricingModel, not per-screen numbers.
- Setup runs in the shared onboarding carousel (MentorOnboarding, MENTOR_STEPS) with theme "mentor-theme"; it always creates the Free plan, and a paid choice only opens payment at /mentor-dashboard?tab=plan&upgrade=.
- The database enforces this: guard_mentor_profile keeps review fields admin-only and mentors may insert only a free subscription; never set approval or a paid tier from the browser.
- Bios are plain text; read older rich-text bios through plainBio.
- A paid mentor plan is granted only server-side: create-payment prices it from _shared/mentorPlans (parity tested) and moves the existing mentor_subscriptions row up after a completed payment; payment-webhook confirms nothing without SENTOO_WEBHOOK_SECRET.
