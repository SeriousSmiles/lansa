# Public shared profile
- /profile/share/:id is one page (SharedProfileContainer) styled only with the token-based `.pp-*` classes inside `.seeker-theme`; member-chosen cover/highlight colors are not applied so contrast and the white brand surface hold for every profile.
- Exam badges come from `fetchCertPasses` + `sealPasses` (tested) and render through CertSeals; self-entered credentials stay a separate "Courses and credentials" list so they never look like LANSA exam badges.
- The page reads only `user_profiles_public` and the anonymously readable exam rows; never add a signed-in-only read, visitors are signed out.
