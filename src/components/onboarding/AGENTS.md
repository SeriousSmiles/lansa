# Account setup
- A company name is used once: companyNameCheck/canContinueWithName in onboardingFlowModel (tested) gate the name step and create_organization_with_owner refuses the same normalized name; change both together. A taken name offers the join request for that company instead.
- Country fields use common/CountryPicker (lib/geo/countries, Caribbean first, stores the name) rather than free text, so stored spellings stay consistent.
