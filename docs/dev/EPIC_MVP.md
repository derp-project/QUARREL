# EPIC - QUARREL MVP

QUARREL is a browser-based Redcode battle arena inspired by "Core War", a game where tiny assembly-like programs fight for control of a shared circular memory core. We are developing a modern take on this in the form of a browser-based game.

## Sprints and their Goals

MVP 1: Local match runner
- Browser editor
- Redcode parser
- Two warriors
- Configurable core size, cycles, process limit
- Step/run controls
- Memory visualization
- Basic results screen

MVP 2: Saved warriors
- LocalStorage or IndexedDB
- Import/export .red files
- Built-in example warriors
- Tutorial bots

MVP 3: Shareable battles
- Encode warriors and settings in URL or gist-like payload
- Replay viewer
- Deterministic seeded runs

MVP 4: Dual-mode foundation (Postal-first)
- Shared contracts for submission/match/replay/leaderboard
- Mode adapter interface in frontend
- Postal and Live execution paths use same replay/result semantics

MVP 5: Postal ladder beta (primary launch)
- GitHub-backed warrior submissions
- Actions-run authoritative matches
- Published leaderboard + replay references
- UX for queued/running/completed match lifecycle

MVP 6: Postal polish + scaling
- Queue budget and match scheduling strategy
- Better diagnostics and first-time onboarding
- Replay durability and artifact indexing

MVP 7: Live ladder alpha (stretch)
- Minimal API + worker + datastore
- Server-authoritative ranking matches
- Shared frontend with mode toggle and parity checks

We will resist real-time multiplayer until the simulator and authoritative execution pipeline are genuinely solid. A deterministic battle viewer remains the motivational engine, first in local mode, then in Postal mode, then in Live mode.

### filesystem
In the workspace, there are two direcroies:
- docs/
- src/
Their purposes are in their names. 

Within those directories, we have
- docs/dev/ 
    where you are reading this. It contains documents we create in support of our develoment process
- docs/references 
    contains old corewar references from usenet
- src/
    contains scaffolding for app components in the form of empty dirs files now

The program entry point shall be `src/index.html`; note thata we are using vite for dev server, so there are public/ and assets/ directories for vite's purposes.

## Architecture

### Parser (redcode-parser/)
  Redcode text -> AST -> assembled instructions

### Assembler
  labels, constants, addressing modes, validation

### MARS VM
  core memory
  process queues
  instruction execution
  cycle limits
  match result

### Visualizer
  memory ring/grid
  process pointers
  writes/bombs/splits/deaths

### Editor
  Monaco or CodeMirror
  syntax highlighting
  compile diagnostics

## Implementation

For the VM, keep it pure and deterministic:
```
runMatch(warriorA, warriorB, settings, seed) -> MatchTrace
```

Then the UI consumes MatchTrace, rather than having rendering tangled with execution. That gives you replay, tests, sharing, and server-side tournament execution later.

## Motivationals
- Do not start by implementing "modern Core War."
- Start by implementing this one tiny pleasure:
- paste two warriors, press Run, watch a circular memory arena light up as they attack each other.
- Everything else is gravy.
