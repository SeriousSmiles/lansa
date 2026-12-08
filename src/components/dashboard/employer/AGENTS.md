# Employer desktop

- From tablet width up, DashboardLayout gives employers EmployerRail + EmployerTopBar (phones keep their tabs); add destinations there, not in per-page tab strips, so navigation exists once.
- /employer-dashboard sections come from ?tab= via employerDesktopNav; page titles use EmployerPageHeader and .ew-* primitives in index.css so every employer screen shares one header.
- "Post a job" is the single top-bar action (?tab=jobs&new=1), which JobManagementTab consumes once, so job creation has one entry.
- Post a job rules (steps, required fields, pay wording, device draft) live in jobs/jobWizardModel (tested); JobPostingWizard renders them with .jw-* for both the desktop dialog and the phone screen, so restyle or add fields there once.
- Company details is one compact `.os-*` panel (logo row, dense field grid, owner row) shared by desktop and phone; add fields to its list instead of new cards so the section stays on one screen.
