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
- [ ] **4 bis. The foot of the site, the FAQ and the legal notice** (Opus 5.5, three pull requests: two sub-steps with a stop between them, one alone, then two more; once step 4 is wholly done, the owner, 2026-11-24; the foot by category and the legal notice added by the owner, 2026-11-30): a foot under the home page (the first visit; the library with step 8) and the pages of text, none under the page of a build (the owner, 2026-11-30: a tool, the foot there takes room and gets in the way of following a build, under a tree whose wheel zooms from step 5; Help, Report a bug and What's next stay in its band, the brand leads to the home page; a thin line there tried, then set aside); the whole foot in the art direction of the foot of Exile Market (`exile-market.sylent.tools`, `src/components/site-footer.astro`, `docs/branding.md`, Footer by category; the owner, 2026-11-30, from its screenshot: its blades, a shade darker than the page, the mark in a watermark cut by the edge), its links sorted under headings, on graph paper under the fluid: « Help » (FAQ, Report a bug, « Join us on Discord » linking https://discord.gg/Jau2K9Fu8C, the channel #pw-help of the Discord server « Sylent », the owner, 2026-11-28), « Legal » (the legal notice, « License Apache 2.0 »), « Project » (the source code, What's next), « Other tools » for Path of Exile 2 by the owner (Exile Market alone for now, https://exile-market.sylent.tools/); « Pathweaver / by Sylent » on the right, « by Sylent » on the line of the notice (no way back to the top: the home pages are short, the owner, 2026-11-30); on the first visit, its paper running on over the top of the foot as the background fades into the shade (the owner, 2026-11-30: a softer edge); then the notice of Grinding Gear Games on one line, « This product isn't affiliated with or endorsed by Grinding Gear Games in any way. » (its developer docs, Third-Party Notice, read again on 2026-11-30: « every public or widely available application » shows it « in a visible location », no place named: the home page and the pages of text), « by Sylent » linking https://sylent.art; the line of sources of the first visit (Mobalytics · Maxroll · poe.ninja · Path of Building) gone, « Your builds stay in this browser. Nothing is sent anywhere. » kept on its first screen, under the zone, where it reassures; a page of questions, FAQ, its answers static (no form: nothing is sent anywhere), its first question « Where do I find a .build file? », drafted by Claude Code and corrected by the owner, each later step adding its own, one anchor a question to link from #pw-help, a link « FAQ » beside « Report a bug » in the bands too; a page **Legal notice** as that of Exile Market (Publisher, Host, Your data, Credits), in the shell of the FAQ; both on the paper and the fluid of the first visit, running on over their foot, the brand and its links floating at their top (the owner, 2026-11-30: one paper for the pages of the site, and no « My library » to one who never dropped a build). New screens, so a sketch of the structure, a wireframe, the mock-up, then the code. Left out: the foot of the library (8), the questions of the later steps, **Discover** ([docs/backlog.md](docs/backlog.md)); the link back from Exile Market to Pathweaver is done in that project. No new guide of the test by hand; one step in `docs/tests/open-builds.md` (the FAQ opened while a build is open, and back).
  - [x] 4bis1 (#73, without code): the structure and the wireframe, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
  - [x] 4bis2 (#73, without code): the mock-up of the foot and the decisions in `specs.md`, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
  - [x] 4bis3 (#74, without code): the content of the FAQ and of the legal notice, in [docs/roadmap-archive.md](docs/roadmap-archive.md).
  - [ ] 4bis4 (Opus 5.5): the foot in Svelte; commits: the archive of 4bis3; the foot, its columns on their blades, its links and their words in Fluent, the notice and the name, What's next from the foot giving the keyboard back to the link that opened it, with their tests; its paper of triangles and the mark laid on their lines, with the test of its place; the foot under the first visit, its paper and its fluid running on over the fade, the sentence of privacy under Paste JSON and the line of sources gone. Sized again at its start (the owner, 2026-12-01): four commits for three, the mark on the paper and the bleed of the page found in the mock-up. Left out: the foot of the library (8), the pages /faq and /legal (4bis5).
  - [ ] 4bis5 (Opus 5.5, in the pull request of 4bis4, after a stop): the pages of text; commits: their shell, its route and the FAQ, its anchors (its accordion and its motion, the folders and their copy, Back to the home page; the folder of Windows tried on Windows first, `%USERPROFILE%` pasted in the explorer); the legal notice, in the format of that of Exile Market; the link « FAQ » in the bands and the step of `docs/tests/open-builds.md`. To size again at its start: the FAQ grew in 4bis3.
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
