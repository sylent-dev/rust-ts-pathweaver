// The pages of text (4bis2; the owner, 2026-11-30: lead A, pages of their own, two of them): the FAQ,
// at /faq, one anchor a question (/faq#where-build-file) to link from #pw-help, and the legal notice,
// at /legal, as that of Exile Market. Their texts are drafts of Claude Code, which the owner corrects.
// On the paper of the first visit and its fluid, running on over their foot (the owner, 2026-11-30: one paper for the
// pages of the site); their top, the brand and the links floating as on the first visit (5; the owner, 2026-11-30: the
// band of the site, 6, set aside: « My library » there is strange to one who never dropped a build). The brand leads
// back to the home page, the library of one who has builds, the builds open staying open.

const FAQ = [
  ["where-build-file", "Where do I find a .build file?", [
    "A .build file holds a build for the Build Planner of Path of Exile 2: its passive tree, its skills and its gear, level by level.",
    "The sites of guides export them beside their builds: Mobalytics, Maxroll, poe.ninja. Some offer to copy its JSON instead: click <a href=\"#\">Paste JSON</a> on the home page, and paste it.",
    "The game reads the builds of its Build Planner from a folder of your documents: <code>Documents\\My Games\\Path of Exile 2\\BuildPlanner</code> on Windows. Drop any file of that folder here.",
  ]],
  ["sent-anywhere", "Is my build sent anywhere?", [
    "No. Pathweaver reads your files in your browser, and your builds stay there. It has no account, no form and no statistics.",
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

const faqArticle = () => `<h1 class="text-title">Questions</h1>
  <p class="text-lead">Yours isn't here? Ask on <a href="${DISCORD_URL}" target="_blank" rel="noopener">Discord, in #pw-help</a>.</p>
  ${FAQ.map(([id, question, answer], index) => `<section class="text-section ${index === 0 ? "is-hover" : ""}" id="${id}">
    <h2><a class="text-anchor" href="#${id}" aria-label="Link to this question">#</a>${question}</h2>
    ${answer.map(line => `<p>${line}</p>`).join("")}
  </section>`).join("")}`;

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
