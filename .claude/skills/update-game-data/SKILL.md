---
name: update-game-data
description: Convert the game data of a new version of Path of Exile 2 (the tree export, RePoE) into the files of the website, check them on the corpus, and commit the new folder. Use it when a new version or patch of the game comes out, or when the owner asks to update the game data.
---

# Update the game data

Goal: the same procedure at each version of the game, so that nothing is forgotten (`docs/game-data.md`). Proper to Pathweaver: it doesn't go back to the template.

## 1. The sources

- **The tree export** of Grinding Gear Games: find the commit named after the new version (`gh api repos/grindinggear/poe2-skilltree-export/commits --jq '.[] | .sha + " " + .commit.message'`). Its tags stop at some versions (none for 0.5.4 and 0.5.5): read the commits, never the tags alone. A patch without a commit of its own keeps the tree of the last one before it. Set `TREE_COMMIT` in `web/scripts/game-data/sources.ts`, the whole hash.
- **Path of Building (PoE2)** for the tooltips of the uniques: its last commit that changed them, once it has the uniques of the new version (about ten days after it; `gh api 'repos/PathOfBuildingCommunity/PathOfBuilding-PoE2/commits?path=src/Data/Uniques&per_page=5' --jq '.[] | .sha + " " + .commit.committer.date + " " + (.commit.message | split("\n")[0])'`). Set `POB_COMMIT` in `web/scripts/game-data/sources.ts`, the whole hash. Before it has them, convert with the commit of the last version: the new uniques show without a tooltip, and the script is run again once it has them.
- **RePoE** serves the latest version of the game only: read <https://repoe-fork.github.io/poe2/version.txt> (`0.5.5.10`). A late update of its volunteers delays the data: wait, or say so to the owner.
- **The version of the game** the page reads: `GAME_VERSION` in `web/src/lib/game-data/format.ts`, the first three numbers of RePoE's version (`0.5.5`), the name of the new folder and the version the warnings name. The script stops when RePoE is at another.
- **Read the terms of each source again** (`docs/game-data.md`, Sources): a license added or changed, a source that stopped. Write the date of the check there.

## 2. The script

From `web/`, with ImageMagick 7 (`magick`) installed:

```sh
npm run game-data -- --cache <a folder of the scratchpad>
```

It writes `web/src/lib/game-data/<version>/`: `sources.json` (the versions read), `tree.json` (the passive tree), `en/passives.json` (its texts), `passive-sheets/` (the sheets of its icons and frames, with their index), `en/gems.json`, `en/ascendancies.json`, `en/bases.json`, `en/uniques.json` and `portraits/`; and the icons of the gems and the images of the items in `web/static/game-data/<version>/gem-icons/` and `item-images/`, each emptied first. RePoE may answer 503 now and then while the images download: run the script again with the same cache, which keeps what came. It stops with the place of the value when a format changed (`ShapeError`): adapt the reading in `web/scripts/game-data/`, with its test, never by skipping the value. Give the same cache folder only for runs of one version: RePoE keeps the same names from one version to the next.

Then delete the folders of the previous version, in the same commit, under `web/src/lib/game-data/` and under `web/static/game-data/`: the page reads one version, and every folder there goes into the build. Git keeps the old ones.

## 3. The checks

- **What the script prints**: the number of gems, of those without a description, of ascendancies, of portraits, of icons of gems and of images of items (with the files RePoE doesn't serve, each named), of bases and of uniques, of the tooltips of uniques (with the uniques without one, each named: Grip of Kulemak and Loreweave at 0.5.5, which Path of Building builds by code, and those whose base is the last written for want of one of the current version: Voll's Protector at 0.5.5, a new one read in its block of Path of Building), and the names several items share, against the previous version (`git diff --stat`, and the lines of `gems.json`, `bases.json` and `uniques.json` that changed: one entry per line; `docs/game-data.md`, The items). The uniques of choices (`choices` in `uniques.json`, ten at 0.5.5): a new one, or one that lost its choices, is read against `docs/game-data.md` (The stats of the uniques); a new form of a block stops the script (`ShapeError`: a prefix it doesn't know, a line of two choices or two groups…, `docs/game-data.md`, The stats of the uniques). A new ascendancy needs its portrait: open two or three of them; a new item class (a class of `uniques.json` the script stops on) is added to `EQUIPMENT_CLASS_IDS` or `UNIQUE_ITEM_CLASSES` of `web/scripts/game-data/items.ts` when it goes into a slot. The item classes left out, which the script prints last but one with their bases and uniques (about sixty at 0.5.5: the gems, the currency, the jewels, the leftovers of Path of Exile 1…), are read each time for a class of equipment it doesn't know yet (a new weapon, a new kind of flask), which it leaves out without stopping: its bases and uniques would be missing from the files, and their hints shown as free text.
- **The passive tree**: the line the script prints (at 0.5.5: 4,544 passives and 5,185 links, 1,730 curved; the passives a class has in place of others, Witch 23, Huntress 18, Druid 18; left out, 368 masteries, 241 nodes without an id, one edge from a node to itself, two passives of a class in place of a node the export doesn't have) against the previous version and against `docs/game-data.md` (The passive tree), whose numbers are brought up to date; `git diff --stat` of `tree.json` and `en/passives.json`, one entry per line (a new icon in the sheets moves the `icon` of the passives after it). The script stops (`ShapeError`) at what needs a decision rather than write a tree with a hole: a node with a name and no id; a passive of an ascendancy without a name (an ascendancy of the version to come: wait for its name, or leave its nodes out with a test); an ascendancy that no longer fits at the centre of the tree (`ascendancies-at-the-centre.ts`: the scale is the owner's, `specs.md`, Passive tree); a curved link from an ascendancy to the rest of the tree; an icon the sheets don't hold; a passive of a class in place of another of a kind other than small or notable; the sheets of the icons in colour and greyed that no longer match. Read the names of the frames of `passive-sheets/sheets.json` against those the drawing uses: a frame renamed or added.
- **The items of the sample**: `npm test -- sample-items` (in `web/`) looks up the items the hints of `web/static/sample.build` name, through the core, in the new folder: every hint but its two free texts, each unique with its tooltip. A unique or a base gone from the version is mended in the sample.
- **The corpus**: `npm test -- game-data.corpus` (in `web/`) looks up every gem and ascendancy of `inputs/builds/`, and the items its hints name, through the core. An id that becomes unknown is listed by its file: a gem renamed or removed by the version (the page then shows it as unknown, `specs.md`, Unknown and invalid entries); a base or a unique renamed shows as a new name in `UNKNOWN_ITEMS`, all free texts at 0.5.5. Report the lists to the owner, then update `MISSES` and `UNKNOWN_ITEMS` of the test with them.
- **The slots of the game**: compare `INVENTORY_IDS` (`crates/build-file/src/inventory_ids.rs`) with the ids of the `Inventories` table of the new version: a slot added or removed by the game would be warned about wrongly, or not at all (`specs.md`, Unknown and invalid entries).
- **The gems of two attributes**: count them (`attributes` of two in `gems.json`) against `specs.md` (Skills); a large change means RePoE changed its colours.
- The checks of `CLAUDE.md` (Development), the web ones at least.

## 4. Commit

On a branch `chore/game-data-<version>`: the new folder, the old one deleted, the sources set, `docs/game-data.md` (its date, the versions read), in one pull request, with what the checks found.
