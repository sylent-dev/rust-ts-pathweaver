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
- [ ] **4. Skills** (23 pull requests, 4e in three since 2026-11-23, 4f in three since 2026-11-24 and 4g in seven since 2026-11-25, 4g4d with 4g4c since 2026-11-28, 4h in two since 2026-11-28, 4h3, 4h4 and 4h5 sharing the second, 4i in two since 2026-11-28, 4j in four since 2026-11-29; Fable 5.2 for 4a, 4c and 4g4c, Opus 5.5 for the others, the owner, 2026-11-22; the levels of the core moved before the pages that open a build, which need them, at the review of 4a). 4a to 4g in [docs/roadmap-archive.md](docs/roadmap-archive.md) (#40 to #57). Critical code (`CLAUDE.md`, Code review: the review again after its fixes until no high or medium finding is left): 4b, 4c, 4g, 4h3, 4h5, 4i2, 4i2b, 4i3. Left out: the tree (5), the inventory (6), the download (7), the library and its list on the home page (8); the marks « new » on the tree and the inventory come with them. One new guide of the test by hand, `docs/tests/open-builds.md` (4e, 4f, 4g), with the steps of the level band (4h).
  - [x] 4e (Opus 5.5, #44, #46, #47): the home page in Svelte, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
  - [x] 4f (Opus 5.5, #48 to #50): the page of a build, its tabs, its bands, the notice and What's next, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
  - [x] 4g (Opus 5.5, 4g4c and 4g4d on Fable 5.2, #51 to #57): the markup of the author's texts, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
  - [x] 4h (Opus 5.5, #58, #59): the level band, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
  - [x] 4i (Opus 5.5, #60, #61): the warnings panel, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
  - [x] 4j (Opus 5.5, in four pull requests, 4j1 and 4j2 sharing the first, 4j4 and 4j5 the third, after a stop; Claude Code, 2026-11-29): the skills, its sub-steps below; 4j6 added (the owner, 2026-11-29). Left out: the inventory and its drawer (6), the tree (5), a card bounded in height for a long text, the cards reached by the keyboard, a note of characters drawn as nothing ([docs/backlog.md](docs/backlog.md)).
    - [x] 4j1 (#62, critical code): the rows of the skills in the right column of the Overview, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
    - [x] 4j2 (#62): « New at N » at the top of the column and the fold, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
    - [x] 4j3 (#63): the Skills tab, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
    - [x] 4j4 and 4j5 (#64): the cards of the gems on hover, the mark of a note and its card, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
    - [x] 4j6, in a pull request of its own: the marks of the notes on the lines of the window of « N changes » and of « New at N » (left to 4j by 4h4; the owner, 2026-11-29); commits: the notes of the changes of the gems through the bridge (`LevelChange`), with their Rust tests; their lines (`change-lines.ts`); the mark and its card on the lines, the notes of a gem that several entries set at a level all in its card, in the order of the file, under one « From the author », in `specs.md` (the owner, 2026-11-29). The notes of the passives and of the gear come with 5c and 6. No hand test. Against its line: the notes of a gem bounded at a hundred, the others counted, « and N more notes » (the owner, 2026-11-29: a file of 2,000 entries can set one gem 2,000 times); one card of a note for the right column; the mark never hidden by a long name, the title of a card isolated from an id holding `\u{202e}`; a note taken off a gem pinned as it is, its words to the backlog.
  - [ ] 4k (Opus 5.5): a refactoring pass on the code of step 4, the core (`crates/`) and the interface (`web/`) alike, read for DRY, KISS and SOLID as `docs/code-quality.md` writes them (Refactoring: the `code-reviewer` agent on each area, a numbered plan the owner accepts, the moves first, one commit per improvement, the tests the same after each commit); no change of behavior. Its commits are listed once the plan is accepted.
- [ ] **4 bis. The foot of the site and the FAQ** (Opus 5.5, about two pull requests; once step 4 is wholly done, the owner, 2026-11-24): the foot of the home page without its line of sources (Mobalytics · Maxroll · poe.ninja · Path of Building), keeping « Your builds stay in this browser. Nothing is sent anywhere. », with « by Sylent » linking https://sylent.art, as the foot of Exile Market (`exile-market.sylent.tools`, `src/components/site-footer.astro`); « Other tools » for Path of Exile 2 by the owner, Exile Market alone for now (https://exile-market.sylent.tools/, « a price checker »); « Join us on Discord » linking https://discord.gg/Jau2K9Fu8C, the channel #pw-help of the Discord server « Sylent » (the owner, 2026-11-28); the notice of Grinding Gear Games, « This product isn't affiliated with or endorsed by Grinding Gear Games in any way. », in a visible place (its developer docs, Third-Party Notice, read on 2026-11-24: every public application); a page of questions, FAQ, its answers static and written by the owner (no form: nothing is sent anywhere), a link « FAQ » beside « Report a bug », its first question « Where do I find a .build file? », each later step adding its own: a new screen, so a sketch of the structure, a wireframe, the mock-up, then the code. The link back from Exile Market to Pathweaver is done in that project.
- [ ] **5. Passive tree**, on the data of 0.5 or of 1.0 (2026-12-11), chosen at its start:
  - 5a (Fable 5.2): the data of the tree exported by Grinding Gear Games, converted, and its graph in a crate of the core;
  - 5b (Fable 5.2): the tree drawn in a canvas with the icons and frames of the game, moved and zoomed, and the passives rising behind the box of What's next (4f4) from its sheet of icons;
  - 5c (Opus 5.5): the level (lit, faded, dimmed), the ascendancy, the weapon sets, the hover, the points spent; the passives taken « of the ascendancy » as a group of their own in the changes of a level, which 4c groups by weapon set alone (`specs.md`, The level);
  - 5d (Opus 5.5): a refactoring pass on the code of step 5, the crate of the tree and its canvas, as 4k.
- [ ] **6. Inventory** (Opus 5.5): the slots laid out as in the game, their hints at the level, the uniques with their stats.
- [ ] **7. Downloading a build** (Opus 5.5): the file written as it was read, with the help on where the game reads it (the merging of a guide set aside until after version 1, the owner, 2026-11-21).
- [ ] **8. Library** (Opus 5.5): the open builds kept in the browser, the home page that lists them, **My library** and the link of the brand in the band of the site that lead to it (moved from 4f3), the browser that refuses to keep them and its notice.
- [ ] **9. Refactoring** (Opus 5.5): a pass on the code of steps 6 to 8, the core and the interface alike, as 4k, before the security audit of the version.

Then, first, **Merge .build** ([docs/backlog.md](docs/backlog.md)); version 2, **The Editor Update**, and version 3, **The Community Update** with French, specified when their turn comes (see [specs.md](specs.md), Versions).
