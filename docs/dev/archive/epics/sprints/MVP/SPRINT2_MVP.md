# SPRINT 2 - MVP

## Sprint 1 Sanity Check Notes
- MVP parser currently supports `#` (immediate) and `$`/implicit direct addressing only.
- `runMatch` is deterministic and returns full frame snapshots for replay, which is simple and testable but memory-heavier for large runs.
- UI currently uses textareas for editing and a grid memory visualizer with step/run/pause/reset playback.

Goal: saved warriors and reusable local workflow.

## Tasks
- [x] Add warrior save/load via `localStorage` (or IndexedDB if needed)
- [x] Add warrior metadata schema (name, source, updated timestamp)
- [x] Add import support for `.red` files
- [x] Add export support for `.red` files
- [x] Add built-in example warriors available on first load
- [x] Add tutorial bots with short inline descriptions
- [x] Add validation/error handling for malformed import data
- [x] Add UI for warrior library management (create, rename, delete, duplicate)
- [x] Add tests for persistence and import/export flows
