# SPRINT 3 - MVP

## Sprint 2 Sanity Check Notes
- Warrior library persists to `localStorage` under a versioned key with metadata fields (`id`, `name`, `source`, `description`, `createdAt`, `updatedAt`, flags).
- Built-ins/tutorial bots are seeded once and treated as read-only in management actions.
- Import/export currently uses plain text `.red` files and lightweight validation; no compression or signed payload support yet.

Goal: shareable deterministic battles and replay.

## Tasks
- [x] Encode warriors + settings into shareable URL payload
- [x] Add payload decode + validation on app load
- [x] Add deterministic seeded runs exposed in UI
- [x] Add replay model sourced from `MatchTrace`
- [x] Add replay controls (play/pause/seek/speed)
- [x] Add copy-share-link UX
- [x] Add backward-compatible payload version field
- [x] Add tests for deterministic replay and URL encode/decode
