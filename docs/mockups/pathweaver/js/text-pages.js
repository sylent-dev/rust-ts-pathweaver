// The pages of text (4bis2; the owner, 2026-11-30: lead A, pages of their own, two of them): the FAQ,
// at /faq, one anchor a question (/faq#where-build-file) to link from #pw-help, and the legal notice,
// at /legal, as that of Exile Market. Their texts are drafts of Claude Code, which the owner corrects.
// On the paper of the first visit and its fluid, running on over their foot (the owner, 2026-11-30: one paper for the
// pages of the site); their top, the brand and the links floating as on the first visit (5; the owner, 2026-11-30: the
// band of the site, 6, set aside: « My library » there is strange to one who never dropped a build). The brand leads
// back to the home page, the library of one who has builds, the builds open staying open.

// The folders where the game reads the builds, in the FAQ, each under the name of its system, without an icon (the
// owner, 2026-12-01: a logo of Linux too hard to draw, so none for either). Windows, that of the box of Download .build
// (js/download-box.js), as the documentation of Grinding Gear Games gives it (pathofexile.com/developer/docs/game
// #buildplanner, read again on 2026-12-01). Linux (the owner, 2026-12-01: « Linux » alone, the game runs there through
// Steam in every case), in the prefix of Proton as the documentation gives it for SteamOS, under the app id of the game
// on Steam, 2694490 (its page on Steam), where the documentation names a folder compatdata/2315204395, not an app id;
// the user of the prefix is always steamuser, whatever the name of the user of Linux (seen in the prefixes of the
// owner's games, 2026-12-01). The prefix lies in the library of Steam where the game is installed: a note for another
// library (the owner's own game is in a second one).
const FAQ_FOLDERS = [
  ["Windows", folderOf("windows").path],
  ["Linux", "~/.local/share/Steam/steamapps/compatdata/2694490/pfx/drive_c/users/steamuser/Documents/My Games/Path of Exile 2/BuildPlanner",
    "Is the game in another Steam library? Start the same path from the folder of that library."],
];
// A folder too long for its line breaks after one of its slashes, never inside a name.
const breakableFolder = folder => escapeHtml(folder).replace(/[/\\]/g, "$&<wbr>");
const gameFolders = () => `<ul class="faq-folders">${FAQ_FOLDERS.map(([system, folder, note]) => `<li>
  <span class="faq-system">${system}</span>
  <div class="faq-path"><code>${breakableFolder(folder)}</code><button type="button" class="faq-path-copy" data-path="${escapeHtml(folder)}">Copy</button></div>
  ${note ? `<span class="faq-folder-note">${note}</span>` : ""}</li>`).join("")}</ul>`;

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

const LEGAL = [
  ["Publisher", [
    "Sylent, a natural person, publishes this site on a non-professional basis.",
    "As article 1-1, II of the law of 21 June 2004 (LCEN) allows, the publisher doesn't show their identity here: the host named below holds it, through the publisher's account.",
    `To contact the publisher: <a href="${REPORT_BUG_URL}" target="_blank" rel="noopener">open an issue on GitHub</a>.`,
  ]],
  ["Host", ["Cloudflare, Inc.", "101 Townsend Street, San Francisco, CA 94107, United States"]],
  ["Your data", [
    "Pathweaver reads your .build files in your browser and keeps your builds there: nothing is sent anywhere. It has no account, no form, no cookie and no statistics.",
    "Cloudflare, which serves the site, sees the address of each visit to deliver its pages. <a href=\"https://www.cloudflare.com/privacypolicy/\" target=\"_blank\" rel=\"noopener\">Read its privacy policy</a>.",
  ]],
  ["Credits", [
    "Manrope and Archivo, under the SIL Open Font License.",
    "The passive tree from the export of Grinding Gear Games; the gems and the items from RePoE; the stats of the uniques from Path of Building, under the MIT License.",
    "Path of Exile and its images belong to Grinding Gear Games.",
  ]],
];

// The top of a page of text: the brand and the links floating over the page.
const textTop = faq => `<div class="text-top">${homeBrand(26)}${homeLinks("", { faq })}</div>`;

// The FAQ, its questions folded in rows (the owner, 2026-12-01; js/faq.js), the one of the anchor in the address open
// (the first, here).
const faqArticle = () => `<h1 class="text-title">Questions</h1>
  <p class="text-lead">Yours isn't here? Ask on <a href="${DISCORD_URL}" target="_blank" rel="noopener">Discord, in #pw-help</a>.</p>
  ${faqQuestions(FAQ)}`;

const legalArticle = () => `<h1 class="text-title">Legal notice</h1>
  ${LEGAL.map(([heading, lines]) => `<section class="text-section">
    <h2>${heading}</h2>${lines.map(line => `<p>${line}</p>`).join("")}
  </section>`).join("")}`;

const textWindow = (faq, article) => `<div class="app-window text-window foot-stack" style="width:${homeWidth()}px">
  <div class="text-body site-paper" data-home-fluid>
    ${textTop(faq)}
    <main class="text-page"><article class="text-article">${article}</article></main>
  </div>
  ${siteFoot({ bleed: true })}
</div>`;
