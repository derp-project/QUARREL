# QUARREL Contracts v1

Status: frozen for Sprint 4 foundation work.

## Versioning Rules
- `contractVersion` is required on all payloads.
- v1 payloads must be backward-stable within the MVP phase.
- Additive fields are allowed only if existing fields remain semantics-compatible.

## IDs
`matchId` (in `MatchSpec`), `warriorId` and owner logins become file names, so they must be 1-128 letters, digits, `.`, `_` or `-`, starting with a letter or digit.

## 1) WarriorSubmission
Represents a user-submitted warrior artifact and provenance.

Required fields:
- `contractVersion`: `"v1"`
- `submissionId`: string
- `createdAt`: ISO-8601 string
- `author`: object
- `warrior`: object
- `provenance`: object

Author:
- `provider`: `"github"`
- `login`: string
- `id`: number

Warrior:
- `warriorId`: string
- `name`: string
- `source`: string
- `sourceSha256`: 64-char hex string
- `rulesetVersion`: string

Provenance:
- `repository`: string (`owner/repo`)
- `ref`: string
- `commitSha`: 40-char hex string

## 2) MatchSpec
Canonical immutable match request.

Required fields:
- `contractVersion`: `"v1"`
- `matchId`: string
- `mode`: `"local" | "postal" | "live"`
- `requestedBy`: string
- `requestedAt`: ISO-8601 string
- `rulesetVersion`: string
- `seed`: integer >= 0
- `settings`: object
- `warriorARef`: object
- `warriorBRef`: object

Settings:
- `coreSize`: integer >= 1
- `maxCycles`: integer >= 1
- `processLimit`: integer >= 1

Warrior refs:
- `warriorId`: string
- `ownerLogin`: string
- `sourceSha256`: 64-char hex string

## 3) MatchResult
Authoritative adjudication output for one `MatchSpec`.

Required fields:
- `contractVersion`: `"v1"`
- `matchId`: string
- `specSha256`: 64-char hex string
- `status`: `"completed" | "failed"`
- `winner`: `"A" | "B" | "draw"`
- `reason`: `"elimination" | "cycle_limit" | "mutual_destruction" | "error"`
- `cycles`: integer >= 0
- `simulatorVersion`: string
- `generatedAt`: ISO-8601 string
- `generatedBy`: object
- `replayRef`: object

GeneratedBy:
- `system`: `"github-actions" | "live-worker" | "local"`
- `runId`: string
- `commitSha`: 40-char hex string

A `failed` result has `reason: "error"` and a non-empty `errors` array, and omits `winner`, `cycles` and `replayRef`.

## 4) ReplayRef
Immutable pointer + integrity envelope for replay trace.

Required fields:
- `contractVersion`: `"v1"`
- `replayId`: string
- `matchId`: string
- `traceFormat`: `"quarrel-trace-v1" | "quarrel-trace-v2"`
- `traceSha256`: 64-char hex string
- `frameCount`: integer >= 0
- `eventCount`: integer >= 0
- `storage`: object

Storage:
- `provider`: `"github-artifact" | "github-pages" | "http"`
- `uri`: string
- `expiresAt`: ISO-8601 string or `null`

## 5) LeaderboardEntry
One ranked row in a ladder snapshot.

Required fields:
- `contractVersion`: `"v1"`
- `ladderId`: string
- `season`: string
- `rank`: integer >= 1
- `warriorId`: string
- `ownerLogin`: string
- `rating`: number
- `wins`: integer >= 0
- `losses`: integer >= 0
- `draws`: integer >= 0
- `matchesPlayed`: integer >= 0
- `updatedAt`: ISO-8601 string

Invariant:
- `matchesPlayed = wins + losses + draws`
