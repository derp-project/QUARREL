# Warrior Library And Sharing

Audience: players and playtesters.
Purpose: manage local warriors, import/export `.red` files, and share reproducible local duels.

## Warrior Library Basics
The `Warrior Library` stores browser-local warrior records.

Built-in warriors:
- Appear as `built-in`.
- Are read-only.
- Can be loaded into either editor.
- Should be duplicated before editing.

Custom warriors:
- Are saved in browser localStorage.
- Can be renamed, duplicated, deleted, imported, and exported.
- Are local to the browser/profile unless exported or shared.

## Common Actions
- `Load -> A`: load selected library warrior into `Warrior A`.
- `Load -> B`: load selected library warrior into `Warrior B`.
- `Save A`: save the current `Warrior A` editor as a custom library warrior.
- `Save B`: save the current `Warrior B` editor as a custom library warrior.
- `New`: create a new custom warrior with starter source.
- `Rename`: rename the selected custom warrior.
- `Duplicate`: copy the selected warrior into an editable custom record.
- `Delete`: remove the selected custom warrior. Built-ins cannot be deleted.
- `Export .red`: download selected warrior source as a `.red` file.
- `Import .red`: load a `.red` or text file as a custom warrior.

## Editing A Built-In Safely
1. Select a built-in warrior.
2. Click `Duplicate`.
3. Select the copied warrior.
4. Click `Load -> A` or `Load -> B`.
5. Edit the source.
6. Click `Save A` or `Save B`.

## Import And Export
Export is useful when:
- You want to preserve a warrior outside browser localStorage.
- You want to submit source through another path later.
- You want to send a `.red` file to another tester.

Import expects:
- A `.red`, `.txt`, or text/plain file.
- Non-empty source.
- A filename that can become the warrior name.

## Share Links
`Copy Share Link` encodes the current local duel into the URL, including:
- `Warrior A` name and source.
- `Warrior B` name and source.
- `Core Size`, `Max Cycles`, `Process Limit`, and `Seed`.

Privacy note:
- Share links include warrior source. Do not share secret or tournament-private warriors with this feature.

## Troubleshooting
- `Built-in warriors are read-only`: duplicate the warrior before editing it.
- `Built-in warriors cannot be deleted`: delete only custom warriors.
- `Source is required`: imported or saved warrior source is empty.
- `Source is too large`: current library limit is `50000` characters.
- Shared URL does not load: try copying the full URL again; long links can be truncated by some chat clients.
