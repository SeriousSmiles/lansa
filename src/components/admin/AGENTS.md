# Admin environment

- Admin numbers come from the admin-only database summaries (`admin_overview`, `admin_dataset`) through `useAdminData`; never count from `user_profiles` flags in the browser, because RLS hides other members' rows and profile copies drift (certified, account type, last seen).
- `admin_overview` / `admin_dataset` are intentionally authenticated SECURITY DEFINER wrappers that check the admin role and call inner `*_data` functions the app cannot execute; add a new list as a new `p_kind` branch plus an `EXPORTS` entry, not a new table policy.
- Page titles, descriptions and navigation live in `ADMIN_NAV` (lib/admin/adminModel, tested); `AdminLayout` renders the header and Back to app for every page, so pages render no title of their own.
- Build pages from `adminUi` primitives and `.ad-*` classes under `.admin-theme` (shared tokens with employer/seeker); segments use lagoon/blue/mango/coral tones, never purple or gray fills.
- Every CSV goes through `adminExport.toCsv` (formula-safe, Curaçao time) and `useAdminExport`, which logs the export; keep column lists in `EXPORTS` so on-screen and Settings exports match.
- Daily segment history is `admin_segment_snapshots`, written by the nightly `admin-segment-snapshot` job; it cannot be backfilled, so show its start date rather than implying older history.
- Phone and desktop share one responsive shell (sidebar from lg, menu sheet below); do not add a separate phone layout.
