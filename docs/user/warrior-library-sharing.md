# Warrior Library And Sharing

Audience: players.
Purpose: save warriors, import and export `.red` files, and share battles.

## Warrior Library
The `Warrior Library` is under `Configuration`, on the `Warrior` tab below the editors. It is stored in this browser only, so clearing your browser's data for the site erases it. Export anything you'd miss.

Warriors marked `built-in` can't be renamed or deleted. Yours are marked `custom`.

- `Load -> A`, `Load -> B`: copy the selected warrior into an editor.
- `Save A`, `Save B`: save an editor's contents as a custom warrior, or update yours if it has the same name.
- `New`: create a warrior and load it into `Warrior A`, replacing what was there.
- `Rename`, `Delete`: change or remove the selected custom warrior.
- `Export .red`: download the selected warrior's source.
- `Import .red`: add a `.red` or `.txt` file to the library, named after the file. Then load it into an editor to use it.

## Edit A Warrior
1. Select it and click `Load -> A`. Editing it there doesn't change the library's copy.
2. Edit the source. To keep the original, or if it is a built-in, give it a new name in the box above.
3. Click `Save A`.

Saving under the same name updates your warrior, and a new name adds another. If the editor holds a different warrior that happens to share a name with one of yours, such as one from a share link, QUARREL asks before replacing it.

The library name is only a label. On the hill, a warrior goes by its `;name` line if it has one.

## Share Links
`Copy Share Link`, on the `Arena` tab, puts the two warriors in the editors, all the match settings and the seed into a link. Anyone who opens it gets the same battle, loaded and ready to play.

- The link contains both warriors' source. Don't share one if you want to keep a warrior secret.
- If `Seed` is `-1`, each visitor gets a different battle. To share the one you just watched, set `Seed` to the number in `Results` first.
- It shares what is in the editors, not a hill battle you are watching. For those, name the two warriors and the round, so others can pick them on the `Postal` tab.

## Troubleshooting
- `Built-in warriors are read-only`: [make your own version](#edit-a-warrior) instead.
- `Source is required`: the editor or imported file is empty.
- `Source is too large`: the library accepts up to 50,000 characters. The hill's limit is lower: 20,000 bytes.
- A shared link doesn't load: copy the whole link again. Some chat apps cut long ones short.
