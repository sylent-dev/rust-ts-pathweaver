# Roadmap

Implementation steps of the features described in [specs.md](specs.md). Each step is delivered in its own pull request, which checks its box, and names the model that carries it out: Opus 5.5, or Fable 5.2 for the hardest steps (twice its price).

## Reference

Read only by the steps that need them:

- [Technical choices](docs/technical-choices.md): the libraries, the services and the main designs, with their reasons.
- [Game data](docs/game-data.md): the sources of the names and stats of the game, their terms, the risks accepted.
- [Cloudflare usage](docs/cloudflare-usage.md): the host, its limits and terms, the token of the deployment, the risks accepted.
- [Build files in the wild](docs/build-files-in-the-wild.md): what the files of the tools do with the format, measured on a corpus.
- [Backlog](docs/backlog.md): ideas and edge cases for later; the owner decides when one becomes a step.
- [Process](process.md): the phases of a project, from the specifications to the build.
- [Roadmap archive](docs/roadmap-archive.md): the detail of the steps done.

## Steps

- [x] **Skeleton**: the workspace, the reading of a `.build` file, a first page, the CI (e45eff5).
- [x] **0. Specifications** (#2, #3).

### Version 1: the viewer

- [x] **1. Wireframes** (#4).
- [x] **2. Mock-up** (#7 to #37): the page of a build, the home page, the library and the phone page, in Frost Night, with its design system.
- [x] **3. Deployment** (#38): the static website on Cloudflare at `pathweaver.sylent.tools`, deployed at each merge.
- [x] **4. Skills** (Opus 5.5, Fable 5.2 for 4a, 4c, 4g4c and 4g4d, #40 to #72, 23 pull requests for 11 planned): the home page, the page of a build with its bands and its tabs, the author's texts, the level band, the warnings, the skills and their cards, then a refactoring pass, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
- [x] **4 bis. The foot of the site, the FAQ and the legal notice** (Opus 5.5, #73 to #79, five pull requests for three planned): the foot of the home page and of the pages of text, the FAQ and the legal notice, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
- [x] **Fix: the motion of a browser test leaking into the next file** (#85, 2026-12-03): the wish for less motion given back before each test by `web/src/browser-tests-setup.ts`, whatever the file; the first visit had failed twice on `main` after the FAQ left it on.
- [x] **Fix: the grace of a card timed too late by its test** (#86, 2026-12-03): `cards-on-hover.browser.spec.ts` starts its clock before the unhover, whose round trip to the browser had been taken off the 200 ms measured; the test had failed once on `main` after #84; the drawer of the inventory, which checked « not yet unrolled » after the hover, timed the same way.
- [x] **The favicon** (#87, 2026-12-03): the mark in `web/static/favicon.svg`, its frame in the accent, its P dark or light after the scheme of the system (`specs.md`, The brand, decided at 2e but never linked), kept the same as `LogoMark.svelte` by a test; one step in `docs/tests/website-online.md`.
- [x] **6. Inventory** (Opus 5.5, #80 to #82, #84, #88, #90, #94 to #98, eleven pull requests for five planned): a sample `.build` opened from the first visit, the items of the game data and the stats of the uniques, the rules of the slots in the core and their warnings, the drawer of the inventory in the Overview, the cards of a slot, the Inventory tab and the hint chosen in its box, then a refactoring pass, on the data of 0.5.5 (`update-game-data` run again at 1.0), in [docs/roadmap-archive.md](docs/roadmap-archive.md).
- [ ] **5. Passive tree**, on the data of 0.5.5 (Claude Code, 2026-12-05, at its start: the tree export has no commit after that of 0.5.5, `bd87e65`; `update-game-data` run again at 1.0):
  - 5a: the data of the tree exported by Grinding Gear Games, converted, and its graph in a crate of the core, and the passives of the sample of 6a written along it; four sub-steps in two pull requests, a stop between the two of one (Claude Code, 2026-12-05, the split accepted by the owner the same day). Tools: specifications and build, nothing visible; no test by hand. Measured on the export at its start: 5,153 nodes, 4,544 kept (the 368 masteries, the 240 places without an id of the ascendancies to come and the root left out); 3,604 of the 3,605 passives of the corpus found, the other the made-up id of a fixture; 1,735 links curved, their centre given; 197 passives of the Oracle and 3 others behind a condition; 61 passives another for a class (Witch 23, Huntress 18, Druid 20); the 22 `isBlighted`, which Path of Building draws as the others (`PassiveTree.lua` leaves them out of the radius of a jewel only). Decided (the owner, 2026-12-05): the passives of the Oracle shown in a build of the Oracle only, a noise for the others. Kept in the data: the centre of a curved link (drawn curved or straight: 5b, in the mock-up first), the condition of a passive, the passives of a class (shown by the card on hover, 5c), the `isBlighted` as the others. Not critical code: `tree.json` is a file of Pathweaver; the passives of a build matched with the tree (5c) are. Left out: the bridge (5b), the state of the passives at a level and the points spent (5c), the passives that cost no point (the options of a choice, `isFree`: 5c), any drawing.
    - [ ] 5a1 (Fable 5.2, with 5a2, a stop between them): the converter of the tree; commits: the archive of 6h, with this split; the passives, their links with the centre of their curve and the start of the class of each ascendancy, in `tree.json`, with their tests (`web/scripts/game-data/passive-tree.ts`); the passives of an ascendancy moved to the centre of the tree (the rule of 2i2, from the script of the mock-up); `docs/game-data.md` and `specs.md`.
    - [ ] 5a2 (Opus 5.5 is enough, on the pattern of the gems and their icons; in the pull request of 5a1, after a stop): the texts and the sheets; commits: `en/passives.json` (the names and the stats by id, those of the passives of a class with them); the sheets of the icons and of the frames copied whole, the place of its icon for each passive; `update-game-data` brought up to them.
    - [ ] 5a3 (Fable 5.2, with 5a4, a stop between them): the graph in the core; commits: the crate `crates/passive-tree` (`pathweaver-passive-tree`) with the lints of the core; `tree.json` read, its errors typed, never a panic; a passive found by its id, its neighbours and its kind, tested on the file of the version.
    - [ ] 5a4 (Opus 5.5 is enough; in the pull request of 5a3, after a stop): the passives of the sample; commits: a path from the start of the Ranger, with its ascendancy, both weapon sets and a respec, and a test that links them to the start of the class at every level; the line of the placeholders out of its description.
  - 5b (Fable 5.2): the tree drawn in a canvas with the icons and frames of the game, moved and zoomed, and the passives rising behind the box of What's next (4f4) from its sheet of icons;
  - 5c (Opus 5.5): the level (lit, faded, dimmed), the ascendancy, the weapon sets, the hover, the points spent; the passives taken « of the ascendancy » as a group of their own in the changes of a level, which 4c groups by weapon set alone (`specs.md`, The level);
  - 5d (Opus 5.5): a refactoring pass on the code of step 5, the crate of the tree and its canvas, as 4k.
- [ ] **7. Downloading a build** (Opus 5.5): the file written as it was read, with the help on where the game reads it (the merging of a guide set aside until after version 1, the owner, 2026-11-21).
- [ ] **8. Library** (Opus 5.5): the open builds kept in the browser, the home page that lists them, **My library** and the link of the brand in the band of the site that lead to it (moved from 4f3), the browser that refuses to keep them and its notice.
- [ ] **9. Refactoring** (Opus 5.5): a pass on the code of steps 7 and 8 (step 6 has its own, 6h), the core and the interface alike, as 4k, before the security audit of the version.
- [ ] **10. Retrospective** (Opus 5.5; asked by the owner, 2026-12-02), right after version 1 is online (`process.md`, Deployment: the audit, the Dependabot pull requests, the guides of `docs/tests/` run again, the tag), while the lessons are fresh: the six points of `process.md` (Retrospective): the success criteria of the version, what went well and what went badly (the pull requests planned against those each step took, what was redone, the models named for the steps), the lessons of `docs/lessons.md` sorted with the owner, the backlog sorted, the memory of Claude Code moved into `CLAUDE.md` or `process.md`; then the lessons carried into the templates (`rust-desktop-template`, `ts-astro-static-website-template`), and whether to draw a template of its own from Pathweaver, the first project with a core in Rust compiled to WebAssembly under a SvelteKit interface, none of the templates having that shape yet.

Then, first, **Merge .build** ([docs/backlog.md](docs/backlog.md)); version 2, **The Editor Update**, and version 3, **The Community Update** with French, specified when their turn comes (see [specs.md](specs.md), Versions).
