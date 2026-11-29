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
- [ ] **4. Skills** (22 pull requests, 4e in three since 2026-11-23, 4f in three since 2026-11-24 and 4g in seven since 2026-11-25, 4g4d with 4g4c since 2026-11-28, 4h in two since 2026-11-28, 4h3, 4h4 and 4h5 sharing the second, 4i in two since 2026-11-28; Fable 5.2 for 4a, 4c and 4g4c, Opus 5.5 for the others, the owner, 2026-11-22; the levels of the core moved before the pages that open a build, which need them, at the review of 4a). 4a to 4g in [docs/roadmap-archive.md](docs/roadmap-archive.md) (#40 to #57). Critical code (`CLAUDE.md`, Code review: the review again after its fixes until no high or medium finding is left): 4b, 4c, 4g, 4h3, 4h5, 4i2, 4i2b, 4i3. Left out: the tree (5), the inventory (6), the download (7), the library and its list on the home page (8); the marks « new » on the tree and the inventory come with them. One new guide of the test by hand, `docs/tests/open-builds.md` (4e, 4f, 4g), with the steps of the level band (4h).
  - [x] 4e (Opus 5.5, #44, #46, #47): the home page in Svelte, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
  - [x] 4f (Opus 5.5, #48 to #50): the page of a build, its tabs, its bands, the notice and What's next, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
  - [x] 4g (Opus 5.5, 4g4c and 4g4d on Fable 5.2, #51 to #57): the markup of the author's texts, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
  - [x] 4h (Opus 5.5, #58, #59): the level band, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
  - [ ] 4i (Opus 5.5): the warnings panel, in five sub-steps and two pull requests (4i3 and 4i4 sharing the second since 2026-11-28: five commits for 4i3, over four) (Claude Code, 2026-11-28: the mock-up draws only the unknown ids, and the warnings of the levels and of an id too long are seen, so the mock-up first; ignoring an id too long touches each reading of the entries in the core). Decided at its start (the owner, 2026-11-28): a support whose valid interval never meets that of its skill is a warning of the part « Levels » (the second review of 4c; none in the corpus); a level of more than 1,000 changes, a warning that names it (at 4h5: a guard-rail rather than resilience, no player changes a thousand things at a level; the corpus changes 27 at most); an id of more than 200 bytes, of any entry (a passive, a gem, a slot, a unique), its entry ignored with a warning (the longest id of the corpus is 65 bytes; a skill of an id of 500 KB with 69,048 supports takes 4.7 s natively and 157 s in the page to read its markers, the review of 4g4c; with ids of 200 bytes, 0.24 s and 0.42 s). Left out: the unknown passives, uniques and slots, which have no game data yet (5, 6).
    - [x] 4i1, 4i2, 4i2b (Opus 5.5, #60): the warnings drawn, the warnings of the file in the core, a file of more than 2,000 entries refused, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
    - [ ] 4i3 (Opus 5.5, critical code: the ids of a stranger matched with the game data; the owner, 2026-11-28), in a pull request of its own: the unknown ids and the panel; commits: the archive of 4i1, 4i2 and 4i2b, this split; the gems read through the bridge with their levels (`OpenedBuild.gemEntries`, from the doors of the entries read, never the entries of the file, so that an id ignored is never looked up nor counted as unknown), the unknown gems and ascendancy looked up in the game data by the page, in a module of its own with its tests; the panel of the About tab (`WarningsPanel.svelte`), its texts in the translation file, each name of a line isolated from its direction (`<bdi>`, an id of a stranger able to hold `\u{202e}`), the column of the reasons only when a line has one, in a column of 460 pixels of its own in a wide window, with its tests. No hand test. The field `changes` of a crowded level (`crowdedLevels`) read as it is, its rename with the vague names of `docs/backlog.md` (The core, for 4k; the owner, 2026-11-28).
    - [ ] 4i4 (Opus 5.5), in the pull request of 4i3, after a stop: the way to the warnings; commits: « N warnings » in the header, which shows the About tab scrolled to them; the step of `docs/tests/open-builds.md` (the link of the header; an id holding `\u{202e}` turns nothing around it). One hand test.
  - [ ] 4j (Opus 5.5): the skills; commits: the gems at the level with their supports (the rule in the core: `Build::at_level` holds each gem once since 4c, and the rows are the entries of the file); their marks; the right column and the Skills tab, its wide layout; the cards on hover, with the icons of the gems added to the script of 4d.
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
