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
- [ ] **6. Inventory** (Opus 5.5, six pull requests, 6d2 sharing that of 6d, 6e2 that of 6e; before step 5, the owner, 2026-12-02: not enough quota of Fable 5.2 for 5a and 5b, the two steps independent; numbered as they were, their references many): the slots laid out as in the game, their hints at the level, the uniques with their stats, on the data of 0.5.5 (`update-game-data` run again at 1.0). Critical code (`CLAUDE.md`, Code review): the item of the game a hint names (6b) and the rules of the slots in the core (6d). No mock-up to draw but the link of 6a: the inventory is drawn and approved (2k2, 2k2c). Left out, in [docs/backlog.md](docs/backlog.md): the field `items` of the Path of Building converters, prefix or suffix, the price, the runes. One new guide of the test by hand, `docs/tests/inventory.md` (6f, 6g), seven steps.
  - [x] 6a to 6d2 (#80 to #82): a sample `.build` opened from the first visit, the items of the game data and the stats of the uniques, the rules of the slots in the core and their warnings, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
  - [x] 6e (with 6e2, a stop between them; split at its start, 2026-12-03: four commits of 600 to 800 lines with their tests): the bar of the drawer of the Overview; commits: the archive of 6d and 6d2, with this split; the place of the slots as in the game and what a slot holds (the image, the grey sticky note of a free text, the « ? » of an unknown id, the name of an empty slot), with one accessor of the `DrawnItem` of an `ItemOfTheGame` (`drawnItemOf`, the review of 6b); the bar: its title, the switch of the weapon set, a thumbnail per hinted slot, eight a row, and the file that names no gear. No test by hand. Against its line: the bar in the flow of the column, at its bottom, never measured (the mock-up measured it), so that the skills fold at once; the name of an empty slot moved to 6e2, with the drawing that shows it; a hint without text a grey sticky note alone, nothing while the game data load, every name in words when they couldn't; the weapon set the same for every open build, as the tab shown.
  - [x] 6e2 (in the pull request of 6e, after a stop): the drawing of the Overview; commits: the drawing unrolled from the bar like a blind (200 ms on the bar, 180 ms, at once with less motion), the column cut to the bar and the skills folded to the room left; the slots the drawing has no place for, in a list under it; the tap of a touch screen; the guide of the test by hand (`docs/tests/inventory.md`, four steps). Left out of 6e and 6e2: the card of a slot on hover (6f), the Inventory tab (6g). Against its line: the sheet of the drawing above the bar, its cut following the bar it measures, rolled back at once without a transition (the specification; the mock-up rolled it back in 180 ms), so that the cut never moves as it is measured; a tap in the drawer, the drawing unrolled included, keeps it open, for the card of a slot (6f).
  - [ ] 6f (with 6g, a stop between them): the card of a slot on hover; commits: the options of a unique of choices in the card of the mock-up (6c: Mageblood, four Legacies of fourteen), and whether the card shows that a unique can no longer be modified (Kalandra's Touch is « Mirrored », left out of its stats at 6c; Rust Exile Market shows it as a tag), then a stop for the owner; the card and its place; its test by hand (a tap on a touch screen).
  - [ ] 6g: the Inventory tab (whether the box of a slot, its look written three times at 6e, gets one place before the tiles of « Upcoming » make a fourth: a component or a class of the global sheet, the review of 6e); commits: the drawing at 44 pixels; the tiles of « Upcoming »; the box of the hint shown, the choice by a click, the edge that flashes and the link from « N changes » to its slot; two steps of the guide.
  - [ ] 6h (the owner, 2026-12-02; whether the core gives each cell its weapon set, the slots of a set listed once in the interface since the review of 6e): a refactoring pass on the code of step 6 alone, the items of the game data, the rules of the slots in the core and the drawing of the inventory, as 4k; one or two pull requests.
- [ ] **5. Passive tree**, on the data of 0.5 or of 1.0 (2026-12-11), chosen at its start:
  - 5a (Fable 5.2): the data of the tree exported by Grinding Gear Games, converted, and its graph in a crate of the core, and the passives of the sample of 6a written along it;
  - 5b (Fable 5.2): the tree drawn in a canvas with the icons and frames of the game, moved and zoomed, and the passives rising behind the box of What's next (4f4) from its sheet of icons;
  - 5c (Opus 5.5): the level (lit, faded, dimmed), the ascendancy, the weapon sets, the hover, the points spent; the passives taken « of the ascendancy » as a group of their own in the changes of a level, which 4c groups by weapon set alone (`specs.md`, The level);
  - 5d (Opus 5.5): a refactoring pass on the code of step 5, the crate of the tree and its canvas, as 4k.
- [ ] **7. Downloading a build** (Opus 5.5): the file written as it was read, with the help on where the game reads it (the merging of a guide set aside until after version 1, the owner, 2026-11-21).
- [ ] **8. Library** (Opus 5.5): the open builds kept in the browser, the home page that lists them, **My library** and the link of the brand in the band of the site that lead to it (moved from 4f3), the browser that refuses to keep them and its notice.
- [ ] **9. Refactoring** (Opus 5.5): a pass on the code of steps 7 and 8 (step 6 has its own, 6h), the core and the interface alike, as 4k, before the security audit of the version.
- [ ] **10. Retrospective** (Opus 5.5; asked by the owner, 2026-12-02), right after version 1 is online (`process.md`, Deployment: the audit, the Dependabot pull requests, the guides of `docs/tests/` run again, the tag), while the lessons are fresh: the six points of `process.md` (Retrospective): the success criteria of the version, what went well and what went badly (the pull requests planned against those each step took, what was redone, the models named for the steps), the lessons of `docs/lessons.md` sorted with the owner, the backlog sorted, the memory of Claude Code moved into `CLAUDE.md` or `process.md`; then the lessons carried into the templates (`rust-desktop-template`, `ts-astro-static-website-template`), and whether to draw a template of its own from Pathweaver, the first project with a core in Rust compiled to WebAssembly under a SvelteKit interface, none of the templates having that shape yet.

Then, first, **Merge .build** ([docs/backlog.md](docs/backlog.md)); version 2, **The Editor Update**, and version 3, **The Community Update** with French, specified when their turn comes (see [specs.md](specs.md), Versions).
