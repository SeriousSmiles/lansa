# Match insights and the candidate dossier
- supabase/functions/_shared/dossier.ts (tested via dossierModel) builds the dossier with plain code from profile, cert_certifications and ai_coach_signals; AI only ever reads its short digest, so adding a source means extending buildDossier, not sending more tables to a model.
- Coach labels enter a dossier only at SIGNAL_CONFIRM_AT mentions and only for members with visible_to_employers; the insight prompt must never name the coach or chat as a source.
- generate-match-summary takes only a candidate id, reads both sides server-side, requires an employer caller and a candidate who is visible, applied to the org, or matched; never trust profile data sent by the browser.
- One AI call per (employer org, candidate) until either digest changes: match_summary_cache is keyed by prompt version + dossier version + employer context version; bump PROMPT_VERSION when the prompt changes. AI failures return fallbackSummary and are not cached.
- candidate_dossiers and match_summary_cache are service-role only (RLS on, no policies, on purpose).
