# QUARREL  Develoer's Guide

QUARREL is a browser-based Redcode battle arena inspired by "Core War", a game where tiny assembly-like programs fight for control of a shared circular memory core. We are developing a modern take on this in the form of a browser-based game.

We are using vite for development, but the code will be deployed to a server running apache, or to gh-pages after build. The CI/CD for this has not been developed yet as the repo is only local at the moment.

## General Instructions
This document was originally intended for collaborators on github, but its present shape is targetted toward LLMs I have involved to build this out quicker. If you, human and LLM alike, have suggestions on improving this file, please let me know or submit a PR with the suggested changes.

-- 

**You should start each new codex session by performing a directory listing of `docs/dev/` followed by reading the file in that directory matching the pattern `EPIC_*.md` (the substring after the underscore matching the glob wildcard shall be considered as a backref and used as the name of he Epic's name for the purpose of nameing Sprint tasklists.) This will b the first thing you do after you read this file.** 

If the files for SPRINT[1..n]_{epic_name_from_backref}.md already exist, read the first one (e.g, `SPRINT1_MVP.md`) and start implementing any open tasks within, marking the checkboxes with an [X] for each task you have completed in a pass. When there are no more open tasks in the SPRINT md file, move the completed sprint's file into `docs/dev/archive/epics/sprints/`, then do a sanity check pass over your changes and write any discrepencies or other hand-off notes that you may have near the top of the next sprint's md file (e.g. SPRINT2_MVP.md) If there are no more SPRINTs for the EPIC, move the EPIC file into the `docs/dev/archive/epicsi/` directory, resolve any findings from your sanity check, and come back so we can plan the next EPIC.

If you find an EPIC md file but none of the Sprints described within it have corresponding task (`SPRINT{n}_{NAME}.md`) files in either `docs/dev` or `docs/dev/archive/...`, take this as your cue to create the requisite `SPRINT[1..n]_{name}.md` files and populate them with the required task checklists. We will follow this process until app completion.

## general guidance
- We should aim for modularity (no "god" functions, clear separation of concerns, ease of maintenance and configurability) and use consistent style throughout, (though we have no explicit STYLE_GUIDE.md to adhere to yet.) 
- We should not bring in extraneous frameworks without prior justification; if you see a pattern or cconcept that would benefit by using a certain framework or library, stop for discussion of the topic before writing code that would make use of it. 
- Prefer thin orchestration over blunt dispatch blocks. Large `switch`/`case` or `if/else` dispatchers should usually be replaced with lookup tables, handler registries, or small strategy modules.
- Core loops should coordinate state flow, not embed every behavior inline.
- Opcode/command/protocol-specific behavior should live in named handlers with narrow inputs and explicit outputs.
- A function is becoming too large when adding one new behavior requires reading unrelated cases, setup, event recording, and result handling in the same body.
- You can keep a "scratchpad" md file you append to as needed if you find yourself making  a choice that you think documenting would bve helpful to new devs - LLMs or humans and future us! 
- If you find a place where some automated testing makes sense, you may write those tests for which we will setup CI/CD, pre-commit hooks, etc at some point later.
- a great way to get up to speed on the codebase without having to randomly read files would be to first read the file `docs/dev/onboarding/first-30-minutes.md` to find some relevant targets to scan.

## Good luck; great work!
You are free to read any file within this project's workspace as needed; I want you to be able to do great work. If you need a tool installed, just ask. Any suggestions at any time, pleae being them to me for discussion, or document them for ater discussion. 
If you have any questions please ask them. We will also have ongoing discussion between each pass. If you are ready to begin, please do!
