# LANSA coach
- The coach contract (15 replies a day, allowed profile fields, action buttons, topics, reply schema, sanitizeReply) lives once in supabase/functions/lansa-coach/coachSpec.ts and the app re-exports it through src/lib/coach/coachModel (tested), so the function and the chat can never disagree on what a reply may contain.
- Replies are data from a closed catalog rendered by CoachBlocks, never model-written HTML; a new card, field or button is added to the catalog, COACH_ACTION_ROUTES and the prompt together.
- The lansa-coach function is the only writer of ai_coach_messages/ai_coach_usage and reads only the caller's own rows by JWT user id; cross-member awareness is limited to anonymous topic counts (ai_coach_topic_stats), never text.
- The coach never changes a profile itself: a profile_field card saves only when the member taps Save, then fires `lansa:profile-updated` so open profile screens reload.
- One chat for both entries: CoachLauncher (mounted once in App.tsx, seekers only, button placement from showCoachButtonOn) and the menu both call openCoach from coachStore.
- Chat UI uses local `.co-*` primitives instead of AI Elements, whose registry targets Tailwind v4/streamed markdown and does not fit this Tailwind v3 structured-card chat.
- The only thing that leaves a coach conversation is fixed labels from COACH_SIGNALS (_shared/mindSignals.ts), counted in ai_coach_signals through coach_note_signals; never store or forward chat text elsewhere, because the chat is private to the member.
