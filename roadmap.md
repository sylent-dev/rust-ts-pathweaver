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
- [ ] **4. Skills** (22 pull requests, 4e in three since 2026-11-23, 4f in three since 2026-11-24 and 4g in seven since 2026-11-25, 4g4d with 4g4c since 2026-11-28, 4h in two since 2026-11-28, 4h3 and 4h4 sharing the second; Fable 5.2 for 4a, 4c and 4g4c, Opus 5.5 for the others, the owner, 2026-11-22; the levels of the core moved before the pages that open a build, which need them, at the review of 4a). 4a to 4g in [docs/roadmap-archive.md](docs/roadmap-archive.md) (#40 to #57). Critical code (`CLAUDE.md`, Code review: the review again after its fixes until no high or medium finding is left): 4b, 4c, 4g, 4h3. Left out: the tree (5), the inventory (6), the download (7), the library and its list on the home page (8); the marks « new » on the tree and the inventory come with them. One new guide of the test by hand, `docs/tests/open-builds.md` (4e, 4f, 4g), with the steps of the level band (4h).
  - [x] 4e (Opus 5.5, #44, #46, #47): the home page in Svelte, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
  - [x] 4f (Opus 5.5, #48 to #50): the page of a build, its tabs, its bands, the notice and What's next, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
  - [x] 4g (Opus 5.5, 4g4c and 4g4d on Fable 5.2, #51 to #57): the markup of the author's texts, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
  - [ ] 4h (Opus 5.5): the level band, in four sub-steps and two pull requests; 4h1 and 4h2 in [docs/roadmap-archive.md](docs/roadmap-archive.md) (#58). Left out: the card of a note on hover (4j), the change shown where a line of the window leads (the gem in its row, the slot, the passives on the tree: 4j, 6, 5c), « New at N » in the right column (4j).
    - [ ] 4h3 (Opus 5.5, critical code): the changes of one level through the bridge (Claude Code, 2026-11-28: the five commits of the old 4h3 split in two sub-steps sharing a pull request, with a stop between them); commits: the archive of 4h1 and 4h2, this split; the changes of one level in the core (`Build::changes_at`), never the hundred at once: a file made to cost copies 2.7 million notes over its levels, about 100 MB (the third review of 4c, `changes/large_files.rs`); the build kept open in the module of the core (`crates/wasm/src/kept_build.rs`), its changes at a level, freed when it closes, and the rule of the handle in `docs/code-quality.md` (the owner, 2026-11-28: a build open is the one handle, each call giving a whole view). No hand test.
    - [ ] 4h4 (Opus 5.5), in the pull request of 4h3, after a stop: the window of « N changes »; commits: the window and its lines, their sign, category (the label in small capitals, moved from 4e1), name and what they hang on, its scroll past 460 pixels; the lines as links to the tabs, Esc and a click outside. Then (the owner, 2026-11-28) the base taken off the name of an item in the core, measured on the corpus. Left to 4j: the marks of the gems and of the notes on the lines, the notes not crossing the bridge yet. In the guide of the test by hand: « N changes » open, the cursor dragged and released outside the band keeps the window, in Chromium and in Firefox (the click after a release was measured in Chromium only).
  - [ ] 4i (Opus 5.5), small, may share the pull request of 4j with a stop: the warnings panel; commits: the unknown ids, the version of the game data, the invalid intervals through the bridge (`Build::invalid_intervals`, in the core since 4c). To decide with the owner at its start: a support whose valid interval never meets that of its skill is shown at no level and listed nowhere (the second review of 4c; none in the corpus). And the bound of the length of an id, its entry ignored with a warning (the owner, 2026-11-28; the longest id of the corpus is 65 bytes): a skill of an id of 500 KB with 69,048 supports takes 4.7 s natively and 157 s in the page to read its markers, 0.47 s and 15.8 s before 4g4c, each sorted table comparing the id whole for each support (the review of 4g4c); with ids of 200 bytes, 0.24 s and 0.42 s.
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
