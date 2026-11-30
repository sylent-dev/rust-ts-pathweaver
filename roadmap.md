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
- [x] **4. Skills** (23 pull requests, 4e in three since 2026-11-23, 4f in three since 2026-11-24 and 4g in seven since 2026-11-25, 4g4d with 4g4c since 2026-11-28, 4h in two since 2026-11-28, 4h3, 4h4 and 4h5 sharing the second, 4i in two since 2026-11-28, 4j in four since 2026-11-29, 4k in five since 2026-11-29; Fable 5.2 for 4a, 4c and 4g4c, Opus 5.5 for the others, the owner, 2026-11-22; the levels of the core moved before the pages that open a build, which need them, at the review of 4a). 4a to 4g in [docs/roadmap-archive.md](docs/roadmap-archive.md) (#40 to #57). Critical code (`CLAUDE.md`, Code review: the review again after its fixes until no high or medium finding is left): 4b, 4c, 4e, 4g, 4h3, 4h5, 4i2, 4i2b, 4i3, 4j1. Left out: the tree (5), the inventory (6), the download (7), the library and its list on the home page (8); the marks « new » on the tree and the inventory come with them. One new guide of the test by hand, `docs/tests/open-builds.md` (4e, 4f, 4g), with the steps of the level band (4h).
  - [x] 4e (Opus 5.5, #44, #46, #47): the home page in Svelte, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
  - [x] 4f (Opus 5.5, #48 to #50): the page of a build, its tabs, its bands, the notice and What's next, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
  - [x] 4g (Opus 5.5, 4g4c and 4g4d on Fable 5.2, #51 to #57): the markup of the author's texts, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
  - [x] 4h (Opus 5.5, #58, #59): the level band, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
  - [x] 4i (Opus 5.5, #60, #61): the warnings panel, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
  - [x] 4j (Opus 5.5, #62 to #65): the skills, the cards of the gems and of the notes, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
  - [x] 4k (Opus 5.5, in five pull requests, two sub-steps each, after a stop; Claude Code, 2026-11-29, from five reviews of the areas, `outputs/2026-11-29-4k-*-code-review.md`, the plan accepted by the owner the same day): a refactoring pass on the code of step 4, the core (`crates/`) and the interface (`web/`) alike, read for DRY, KISS and SOLID as `docs/code-quality.md` writes them (Refactoring: the moves first, one commit per improvement, the tests the same after each commit); no change of behavior but the two fixes named. Critical code touched, so the review again until no high or medium finding is left: 4k1 to 4k4, 4k6, 4k7, 4k9. No hand test. Left out, to [docs/backlog.md](docs/backlog.md): the sentinels of `write` and `content_key` (7), a pasted build that doesn't close the window open (unreachable), the durations of the mock-up without tokens; left as they are: `ThingRead::last_read` (a hot path), the three partitions of the kinds of gems.
    - [x] 4k1 (#66, critical code): the core, moves and tests, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
    - [x] 4k2 (#66, critical code): the core, improvements, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
    - [x] 4k3 (#67, critical code): the bridge, tests and moves, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
    - [x] 4k4 (#67, critical code): the bridge, improvements, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
    - [x] 4k5 (#68): the interface, the tests shared, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
    - [x] 4k6 (#68): the interface, the calls shared, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
    - [x] 4k7 (#71, critical code): the skills, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
    - [x] 4k8 (#71): the names of the page, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
    - [x] 4k9 (the first visit, critical code, #72); commits: the first visit choosing the zone or the field, `DropZone` without `isPasting`; the styles and the words of the zone written once; the Fluent ids named by what they say; `Brand` set by its parent, the sizes of the fluid with their units, the names of the scripts. Against its line: the zone and the field drawn in a box of their own, `ZoneBox`, which sets their shared looks as custom properties, rather than in the stage of `FirstVisit`; `side-more-skills` as `more-skills-folded`, the prefix `skills-` being the Skills tab's; the sentinel of the veins (`NO_DOWNSTREAM`) and the energy of a still fluid (`MOST_ENERGY_OF_A_STILL_FLUID`) named too, from the same recommendation, `step` timed at 149 ms for 3,000 frames before and after; `LogoMark` sized in CSS (`--logo-mark-side`); the brand set by its parents through the tokens of the brand themselves, rather than four names of its own (the owner, 2026-11-30, at the review); the test of the zone alone mounted in a box of 560 × 260, the test of the page with the style sheets; every screenshot of the first visit, the phone page and the band the same as `main` to the pixel.
    - [x] 4k10 (the bands and the styles, #72), in the pull request of 4k9, after a stop; commits: a fix, the layout of the band before its measure in one place (`bandLayout`); one portrait of a build for its header and its label; one pop for the windows over the page; the font of the titles and the link « and N more » in the base style (`docs/backlog.md`, The copy into Svelte), checked by screenshots. Against its line: the layout before the measure `unmeasuredBandLayout`, beside `bandLayout`, the assertion of its test changed (every build a tab rather than `undefined`) and renamed; `BuildPortrait.svelte`, `portraitOf`, read by the colophon too, `SMALL_PORTRAIT_SIDE` and `LARGE_PORTRAIT_SIDE`, after two tests of the header (its square empty without an ascendancy, no ascendancy named while the game data load); the global class `popover` holds the place, the corners and the shadow of the windows over the page with their pop; the global classes `title-font` and `more-link`, not `title`, which components use for their own titles, the entry of the backlog closed and the class names of a test of the right column read whole (`title title-font`); every screenshot the same as `main` to the pixel, but « and N more skills », which no build of the corpus folds at the sizes tried, checked by its declarations alone, then by a test of the styles of the column; two reviews of the branch, the first applied whole (ten findings, two medium: the menu of « +N ▾ » and the links « and N more » pinned by no test), the second without a high or medium finding, its three low ones applied.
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
