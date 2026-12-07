# Resources
- Guide copy, practice questions and PDFs come from one file, src/lib/resources/hospitalityResources.ts; after editing it run `bun scripts/build-resource-pdfs.tsx` so the downloads in public/downloads/resources never drift from the screen.
- Scoring and "completed" rules live in resourceModel (tested); results persist per member in resource_progress and never go down.
- Resource screens use the `.rs-*` styles on top of the certification `.cz-*` language; colour comes from the pillar's data-tone.
