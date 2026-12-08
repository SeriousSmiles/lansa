# Resources
- Guide copy, practice questions and PDFs come from one file, src/lib/resources/hospitalityResources.ts; after editing it run `bun scripts/build-resource-pdfs.tsx` so the downloads in public/downloads/resources never drift from the screen.
- Scoring and "completed" rules live in resourceModel (tested); results persist per member in resource_progress and never go down.
- Resource screens use the `.rs-*` styles on top of the certification `.cz-*` language; colour comes from the pillar's data-tone.
- The /resources library merges LANSA guides, content_videos and mentor_documents into one LibraryItem list in resourceLibraryModel (tested): its INDUSTRIES and SCENARIOS are the only topic lists, and TopicFields is the only input for them, so filters and forms never disagree.
- "Recommended by LANSA" means source 'lansa' (guides, and videos without a mentor_id); never promote mentor content into that shelf by styling alone.
- Mentor documents are files only (PDF, Word, PowerPoint, Excel, 20 MB) in the private mentor-documents bucket under <user-id>/; members download through short-lived signed links, and the limits are mirrored in the bucket, prepare_mentor_document and documentProblem.
- Mentor document plan limits live in DOCUMENT_LIMITS (tested) and check_mentor_document_limit; change both together.
- Library colour is data: a card's shade and its filter chip both come from the situation's tone in SCENARIOS (scenarioTone, tested); keep page surfaces white rather than adding blue panels.
