# Public shared profile
- /profile/share/:id is one page (SharedProfileContainer) styled only with the token-based `.pp-*` classes inside `.seeker-theme`; member-chosen cover/highlight colors are not applied so contrast and the white brand surface hold for every profile.
- Exam badges come from `fetchCertPasses` + `sealPasses` (tested) and render through CertSeals; self-entered credentials stay a separate "Courses and credentials" list so they never look like LANSA exam badges.
- The page reads only `user_profiles_public` and the anonymously readable exam rows; never add a signed-in-only read, visitors are signed out.
- ProfileDocument is the one read-only profile (hero, badges, sections); the public page and the owner's phone Preview both render it, so a layout change shows in both and the preview never drifts from what visitors see.
- The edit page (ProfileContent, phone and desktop) is the same shape: ProfileEditHero plus the existing editors flattened by the `.pe` rules in index.css with one fixed accent; restyle editors there, and keep identity fields in ProfileEditHero so their deep-link listeners exist once.
