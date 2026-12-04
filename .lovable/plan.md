# Event-to-LANSA guided journey (Let's Link pilot)

Turn the strategy document into a real, optional guided journey that starts after someone saves an event connection, gives them one quick win, then invites one relevant next step. RSVP and admission stay untouched.

## What people will see

**Opportunity seekers (after saving a contact, on Connections, and on their pass)**
- A warm invitation card: "Keep the conversation going: build a profile and CV that show what you can bring." Buttons: **Build my CV** and **Later, back to my pass**.
- A short 4-step guide with a progress bar based only on real profile data:
  1. Choose your win ("Build a CV you can send"): import a CV or enter details by hand, neither required.
  2. Add evidence ("Show what you're good at"): students see study/projects/volunteering prompts; professionals see experience/achievements prompts.
  3. Review and export ("Your CV, ready to share"): opens the existing resume editor; missing essentials are listed first.
  4. Next step ("Take one more useful step"): one suggestion picked from real progress: share profile QR, explore Jobs, or take the free certification.
- Returning visitors resume where they stopped, or see the next unfinished milestone.

**Businesses (in saved connections)**
- Invitation card: "Make the next hiring step easier: keep your contacts together, then prepare a role." Buttons: **Set up my hiring workspace** and **Later, keep networking**.
- 4-step guide: Reconnect (saved contacts only) → Confirm the company (create or join, permissions checked) → Prepare a real role (existing job wizard, preview before publishing) → Continue hiring (applicants, certified and verified candidates, chat only where allowed).
- "Not hiring today?" keeps the card dismissed without forcing a vacancy.

**Rules kept from the document**
- Guidance never blocks RSVP, pass or check-in; it is always dismissible.
- The account type decides the path, never the RSVP "joining as" answer.
- No attendee directory, automatic outreach, seeker editor for employers, or invented credentials.

## Technical details

- New pure model `src/lib/events/eventJourneyModel.ts` (tested): derives seeker/business milestones from existing data (user_profiles fields, resume export record, profile QR share, certification, organization membership, job_listings_v2 drafts/published, applicants), picks the single next step, and maps student vs professional by `professional_stage`.
- New `EventJourneyCard` (invitation) and `EventJourneyGuide` (drawer on phone, side panel on desktop) under `src/components/events/journey/`, using `.ee-*` primitives, LansaIcon and the extended palette.
- Placement: Connections page (replaces the current two plain links), EventPass after a saved connection, and seeker/employer Home as a single resumable card while the journey is open.
- Persistence: dismiss/"Later" and current step stored per user in a small `event_journey_progress` table (user_id, event_id, track, dismissed_at, last_step, completed_at) with grants, RLS bound to `auth.uid()`; query key added to `PRIVATE_EVENT_QUERY_ROOTS`.
- Measurement from the document: record prompt view, guide start and first win (CV export / reviewed vacancy) as timestamps on that row so acceptance and activation can be read later.
- Deep links reuse existing destinations: `/profile/resume-editor`, CV upload drawer, QRCodeModal, `/jobs`, certification hub, onboarding company step, JobPostingWizard, `/organization/settings`.
- Update AGENTS.md (journey model is the single owner of event next steps) and memory (guidance must stay optional and benefit-led).

## Optional ideas
- Follow-up email after the event, only with consent.
- Organizer view of journey acceptance per event.
