# QUARREL Developer's Guide

QUARREL is a browser-based Redcode battle arena inspired by "Core War", a game where tiny assembly-like programs fight for control of a shared circular memory core. We are developing a modern take on this in the form of a browser-based game.

We are using vite for development. The repo is public at https://github.com/derp-project/QUARREL, and every push to `main` is tested, built and deployed to GitHub Pages at https://derp-project.github.io/QUARREL/. `main` is protected, so changes go through a pull request with passing tests and build.

## General Instructions
This document was originally intended for collaborators on github, but its present shape is targeted toward LLMs I have involved to build this out quicker. If you, human and LLM alike, have suggestions on improving this file, please let me know or submit a PR with the suggested changes.

-- 

**You should start each new agent session by performing a directory listing of `docs/dev/` followed by reading the file in that directory matching the pattern `epic-*.md` (the substring after the `epic-` matching the glob wildcard shall be considered as a backref and used as the Epic's name for the purpose of naming Sprint tasklists.) This will be the first thing you do after you read this file.** 

If the files for `sprint[1..n]-{epic-name-from-backref}.md` already exist, read the first one (e.g, `sprint1-MVP.md`) and start implementing any open tasks within, marking the checkboxes with an [X] for each task you have completed in a pass. When there are no more open tasks in the sprint md file, move the completed sprint's file into `docs/dev/archive/epics/sprints/{epic-name}/`, then do a sanity check pass over your changes and write any discrepancies or other hand-off notes that you may have near the top of the next sprint's md file (e.g. sprint2-MVP.md). If there are no more SPRINTs for the epic, move the epic file into the `docs/dev/archive/epics/` directory, resolve any findings from your sanity check, and come back so we can plan the next epic.

If you find an epic md file but none of the sprints described within it have corresponding task (`sprint{n}-{name}.md`) files in either `docs/dev` or `docs/dev/archive/...`, take this as your cue to create the requisite `sprint[1..n]-{name}.md` files and populate them with the required task checklists. We will follow this process until app completion.

## general guidance
- We should aim for modularity (no "god" functions, clear separation of concerns, ease of maintenance and configurability) and use consistent style throughout, (though we have no explicit style-guide to adhere to yet.) 
- We should not bring in extraneous frameworks without prior justification; if you see a pattern or concept that would benefit by using a certain framework or library, stop for discussion of the topic before writing code that would make use of it. 
- Prefer thin orchestration over blunt dispatch blocks. Large `switch`/`case` or `if/else` dispatchers should usually be replaced with lookup tables, handler registries, or small strategy modules.
- Core loops should coordinate state flow, not embed every behavior inline.
- Opcode/command/protocol-specific behavior should live in named handlers with narrow inputs and explicit outputs.
- A function is becoming too large when adding one new behavior requires reading unrelated cases, setup, event recording, and result handling in the same body.
- You can keep a "scratchpad" md file you append to as needed if you find yourself making a choice that you think documenting would be helpful to new devs - LLMs or humans and future us! 
- If you find a place where some automated testing makes sense, you may write those tests. CI runs `npm test` and `npm run build` on every pull request; there are no pre-commit hooks yet.
- a great way to get up to speed on the codebase without having to randomly read files would be to first read the file `docs/dev/onboarding/first-30-minutes.md` to find some relevant targets to scan.

## Good luck; great work!
You are free to read any file within this project's workspace as needed; I want you to be able to do great work. If you need a tool installed, just ask. Any suggestions at any time, please bring them to me for discussion, or document them for later discussion. 
If you have any questions please ask them. We will also have ongoing discussion between each pass. If you are ready to begin, please do!
