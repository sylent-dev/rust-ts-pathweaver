// The pages of text (4bis2; the owner, 2026-11-30: lead A, pages of their own, two of them): the FAQ,
// at /faq, one anchor a question (/faq#where-build-file) to link from #pw-help, and the legal notice,
// at /legal, as that of Exile Market. Their texts are drafts of Claude Code, which the owner corrects.
// On the paper of the first visit and its fluid, running on over their foot (the owner, 2026-11-30: one paper for the
// pages of the site); their top, the brand and the links floating as on the first visit (5; the owner, 2026-11-30: the
// band of the site, 6, set aside: « My library » there is strange to one who never dropped a build). The brand leads
// back to the home page, the library of one who has builds, the builds open staying open.

// The folders where the game reads the builds, in the FAQ, each under the name of its system, without an icon (the
// owner, 2026-12-01: a logo of Linux too hard to draw, so none for either), the icon that copies it beside it. Windows from the folder
// of the user (the owner, 2026-12-01: a path that starts at the root, to copy), %USERPROFILE%, which the address bar of
// the explorer of Windows turns into C:\Users\<name> (tried on Windows by the owner, 2026-12-02); the documentation
// of Grinding Gear Games (pathofexile.com/developer/docs/game#buildplanner, read again on 2026-12-01) writes
// C:/Users/Name/…, a name each player would have to change. Nothing for Documents moved to OneDrive (the owner,
// 2026-12-01). Linux (the owner, 2026-12-01: « Linux » alone, the game runs there through Steam in every case), in the
// prefix of Proton as the documentation gives it for SteamOS, under the app id of the game on Steam, 2694490 (its page
// on Steam), where the documentation names a folder compatdata/2315204395, not an app id; the user of the prefix is
// always steamuser, whatever the name of the user of Linux (seen in the prefixes of the owner's games, 2026-12-01).
// The prefix lies in the library of Steam where the game is installed: a note for another library (the owner's own
// game is in a second one). The box of Download .build (step 7, js/download-box.js) still says Documents\… and Steam
// Deck (docs/backlog.md).
const FAQ_FOLDERS = [
  ["Windows", "%USERPROFILE%\\Documents\\My Games\\Path of Exile 2\\BuildPlanner"],
  ["Linux", "~/.local/share/Steam/steamapps/compatdata/2694490/pfx/drive_c/users/steamuser/Documents/My Games/Path of Exile 2/BuildPlanner",
    "Is the game in another Steam library? Start the same path from the folder of that library."],
];
// A folder too long for its line breaks after one of its slashes, never inside a name: each piece unbreakable, ending
// at a slash, a <wbr> between them (a <wbr> alone adds a break, and leaves those of the spaces of « My Games »).
const breakableFolder = folder => folder.split(/(?<=[/\\])/).map(piece => `<span class="faq-piece">${escapeHtml(piece)}</span>`).join("<wbr>");
const gameFolders = () => `<ul class="faq-folders">${FAQ_FOLDERS.map(([system, folder, note]) => `<li>
  <span class="faq-system">${system}</span>
  <div class="faq-path"><code>${breakableFolder(folder)}</code><button type="button" class="faq-path-copy" data-path="${escapeHtml(folder)}" aria-label="Copy the folder" title="Copy the folder">${icon(15, ICONS.copy)}</button></div>
  ${note ? `<span class="faq-folder-note">${note}</span>` : ""}</li>`).join("")}
  <li class="faq-announce" aria-live="polite"></li></ul>`;

// The questions (the owner, 2026-12-01: two for now, then a third, the folder of the game, which the first answered
// without being asked; the later steps add theirs). An answer is a list of paragraphs, or of blocks of their own.
const FAQ = [
  ["where-build-file", "Where do I find a .build file?", [
    "A .build file holds a build for the Build Planner of Path of Exile 2: its passive tree, its skills and its gear, level by level.",
    "The sites of guides export them beside their builds: Mobalytics, Maxroll, poe.ninja. Some offer to copy its JSON instead.",   // no link to Paste JSON, which led nowhere (the owner, 2026-12-01)
  ]],
  ["build-in-game", "How do I get a .build file into the game?", [
    "Put it in the folder where Path of Exile 2 reads the builds of its Build Planner:",
    gameFolders,
    "The game watches this folder: a file put there shows in its Build Planner.",
  ]],
  // A line break after « stay there » (the owner, 2026-12-01: the two sentences each on its line, easier to read).
  ["sent-anywhere", "Is my build sent anywhere?", [
    "No. Pathweaver reads your files in your browser, and your builds stay there.<br>It has no account, no form and no statistics.",
  ]],
];

// The legal notice (4bis3; the owner, 2026-12-01: « exactement le même format » as that of Exile Market, its spacing
// included, src/components/legal-page.astro and src/content/en/legal.json, at its commit 8a5855f): its four parts, their
// lines; its links open a new tab. The host as Cloudflare gives itself in its Terms of Use (cloudflare.com/website-terms,
// read on 2026-12-01: its address, and the number « If you have questions about these terms or anything else about
// Cloudflare »); its credits, the libraries of the data under their licenses (MIT, read in their LICENSE.md on
// 2026-12-01). Exile Market links « Personal data » to its privacy policy; Pathweaver, which keeps nothing, says it there.
const LEGAL = [
  ["Publisher", [
    "Sylent, a natural person, publishes this site on a non-professional basis.",
    "As article 1-1, II of the law of 21 June 2004 (LCEN) allows, the publisher doesn't show their identity here: the host named below holds it, through the publisher's account.",
    `To contact the publisher: <a href="${REPOSITORY_URL}/issues" target="_blank" rel="noopener">open an issue on GitHub</a>.`,
  ]],
  ["Host", [
    "Cloudflare, Inc.",
    "101 Townsend Street, San Francisco, CA 94107, United States",
    "+1 650 319 8930",
  ]],
  ["Personal data", [
    "Pathweaver reads your .build files in your browser and keeps your builds there: nothing is sent anywhere. It has no account, no form, no cookie and no statistics.",
    "Cloudflare, which serves the site, sees the address of each visit to deliver its pages: <a href=\"https://www.cloudflare.com/privacypolicy/\" target=\"_blank\" rel=\"noopener\">its privacy policy</a>.",
  ]],
  ["Credits", [
    "Manrope and Archivo, under the SIL Open Font License.",
    "The passive tree from the data export of Grinding Gear Games.",
    "RePoE, © 2016 brather1ng, under the <a href=\"https://github.com/repoe-fork/repoe/blob/master/LICENSE.md\" target=\"_blank\" rel=\"noopener\">MIT License</a>.",
    "Path of Building Community, © 2016 David Gowor, under the <a href=\"https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/blob/dev/LICENSE.md\" target=\"_blank\" rel=\"noopener\">MIT License</a>.",
    "Path of Exile and its images belong to Grinding Gear Games.",
  ]],
];

// The top of a page of text: the brand and the links floating over the page.
const textTop = faq => `<div class="text-top">${homeBrand(26)}${homeLinks("", { faq })}</div>`;

// The FAQ, its questions folded in rows (the owner, 2026-12-01; js/faq.js), the one of the anchor in the address open
// (the first, here); the way back to the home page under them (js/back-home.js).
const faqArticle = () => `<h1 class="text-title">Questions</h1>
  <p class="text-lead">Yours isn't here? Ask on <a href="${DISCORD_URL}" target="_blank" rel="noopener">Discord, in #pw-help</a>.</p>
  ${faqQuestions(FAQ)}
  ${backHome()}`;

// The legal notice as that of Exile Market: its title in capitals, centred, in a band of its own; its parts in a column
// of 42.5 em; the way back to the home page under them (the owner, 2026-12-01: « on fluidifie la navigation »).
const legalArticle = () => `<h1 class="legal-title">Legal notice</h1>
  <div class="legal">${LEGAL.map(([heading, lines]) => `<section>
    <h2>${heading}</h2>${lines.map(line => `<p>${line}</p>`).join("")}
  </section>`).join("")}
  ${backHome()}</div>`;

// A page of text: the FAQ, or the legal notice (`legal`), which has the format of that of Exile Market.
const textWindow = (faq, article, { legal = false } = {}) => `<div class="app-window text-window foot-stack" style="width:${homeWidth()}px;min-height:${HOME_HEIGHT}px">
  <div class="text-body site-paper" data-home-fluid>
    ${textTop(faq)}
    <main class="text-page ${legal ? "is-legal" : ""}"><article class="text-article">${article}</article></main>
  </div>
  ${siteFoot({ bleed: true })}
</div>`;
