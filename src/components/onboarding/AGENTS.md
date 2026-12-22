# Account setup
- A company name is used once: companyNameCheck/canContinueWithName in onboardingFlowModel (tested) gate the name step and create_organization_with_owner refuses the same normalized name; change both together. A taken name offers the join request for that company instead.
- Country fields use common/CountryPicker (lib/geo/countries, Caribbean first, stores the name) rather than free text, so stored spellings stay consistent.
- New companies get an optional "new on LANSA" feed post at the announce step: companyAnnouncementModel (tested) owns styles, shapes and wording, companyAnnouncementCard draws the same picture for preview and upload, and it publishes through careerFeedService.create once; keep Skip small and the preview large.

# CV import
- CV import uses parse-cv/extractionModel as the pure server/client normalization contract and cvImportModel for selection-to-profile mapping; keep the extraction prompt server-only in parse-cv/prompt so both review entry points preserve About me without exposing inference instructions.
