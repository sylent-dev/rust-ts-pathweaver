// The foot of the site (4bis2; the owner, 2026-11-30): under the home page (the first visit, the
// library) and the pages of text, at the bottom of their scroll, a thin line under the page of a build
// (thinFoot, below); its links sorted under four headings, in the art direction
// of the foot of Exile Market (the owner, 2026-11-30, from its screenshot: its blades, a shade darker
// than the page, the mark in a large watermark cut by the edge, the notice on one line), on graph
// paper with the fluid of the first visit; under them, the notice of Grinding Gear Games on one line
// (its developer docs, Third-Party Notice: every public application), and on the right the brand over
// « by Sylent », on the line of the notice (the owner, 2026-11-30); no way back to the top (set aside by
// the owner, 2026-11-30: the home pages are short).
// Open decisions: every control of the panel « Foot » (js/page.js), set at once by a temperature (7 to 10).

const DISCORD_URL = "https://discord.gg/Jau2K9Fu8C";
const REPOSITORY_URL = "https://github.com/sylent-dev/rust-ts-pathweaver";
const EXILE_MARKET_URL = "https://exile-market.sylent.tools/";
const SYLENT_URL = "https://sylent.art";
const GGG_NOTICE = "This product isn't affiliated with or endorsed by Grinding Gear Games in any way.";

// A link of the foot: a page of the site, a box of the page (`action`), or a site of its own, in a new tab.
const footLink = ({ label, href = "#", action = "", outside = false }) =>
  `<a class="foot-link" href="${href}" ${action ? `role="button" data-action="${action}" aria-expanded="false"` : ""} ${outside ? 'target="_blank" rel="noopener"' : ""}>${label}</a>`;

const FOOT_COLUMNS = [
  ["Help", [{ label: "FAQ" }, { label: "Report a bug", href: REPORT_BUG_URL, outside: true },
    { label: "Join us on Discord", href: DISCORD_URL, outside: true }]],
  ["Legal", [{ label: "Legal notice" }, { label: "License Apache 2.0", href: `${REPOSITORY_URL}/blob/main/LICENSE`, outside: true }]],
  ["Project", [{ label: "Source code", href: REPOSITORY_URL, outside: true }, { label: "What's next", action: "next-toggle" }]],
  ["Other tools", [{ label: "Exile Market", href: EXILE_MARKET_URL, outside: true }]],
];

// The fluid follows square lines only: on the triangles (16), it is left out (the owner, 2026-11-30: the page above
// has it already).
// `bleed`: the paper of the page above (.home-drop, .site-paper) running on over the top of the foot and fading (the
// owner, 2026-11-30: a softer edge), in the phase of its lines, measured once drawn (bleedPhases).
const siteFoot = ({ bleed = false } = {}) => `<footer class="site-foot graph-paper" data-grid="${chosen.footGrid}" data-blade="${chosen.footBlade}"
  data-mark-ink="${chosen.footMarkInk}" data-mark-layer="${chosen.footMarkLayer}" data-edge="${chosen.footEdge}" data-brand="${chosen.footBrand}"
  ${chosen.footGrid === "16" ? "" : "data-home-fluid"}>
  ${bleed ? `<div class="foot-bleed" aria-hidden="true"></div>
    <canvas class="foot-bleed-fluid" aria-hidden="true"></canvas>` : ""}
  <div class="foot-mark" aria-hidden="true">${logoMark(300)}</div>
  <div class="foot-row">${FOOT_COLUMNS.map(([heading, links]) => `<div class="foot-column">
    <h2 class="foot-heading"><span>${heading}</span></h2>
    <ul>${links.map(link => `<li>${footLink(link)}</li>`).join("")}</ul>
  </div>`).join("")}</div>
  <p class="foot-brand"><span class="foot-name">${logoMark(22)}<span class="logo-name">Pathweaver</span></span>
    <a class="foot-by" href="${SYLENT_URL}" target="_blank" rel="noopener">by Sylent</a></p>
  <p class="foot-notice">${GGG_NOTICE}</p>
</footer>`;

// The paper of the page over its foot goes on from where its lines stop: from the height of the page, which a page
// of text only knows once drawn, and the tile of its paper.
function bleedPhases() {
  for (const bleed of document.querySelectorAll(".foot-bleed")) {
    const page = bleed.closest(".site-foot").previousElementSibling;
    const tile = parseFloat(getComputedStyle(page).getPropertyValue("--home-grid"));
    bleed.style.setProperty("--bleed-tile", `${tile}px`);
    bleed.style.setProperty("--bleed-phase", `${(tile - page.offsetHeight % tile) % tile}px`);
  }
}
AFTER_RENDER.push(bleedPhases);

// The thin foot under the page of a build (the owner, 2026-11-30: the whole foot there takes too much room and gets
// in the way of following a build): one line on the shade of the page, a divider over it, no grid, watermark or fluid;
// the notice on the left, on the right by variant (thinFoot) 30 the legal notice and the signature, 31 the same with
// the small mark, 32 the signature alone. Help, Report a bug and What's next stay in the band of the site.
const thinFoot = () => `<footer class="site-foot-thin">
  <p class="foot-notice">${GGG_NOTICE}</p>
  <p class="thin-end">${chosen.thinFoot === "32" ? "" : `<a class="foot-link" href="#">Legal notice</a><span class="thin-dot" aria-hidden="true">·</span>`}
    <span class="thin-sign">${chosen.thinFoot === "31" ? logoMark(14) : ""}<span class="logo-name">Pathweaver</span>
    <a class="foot-by" href="${SYLENT_URL}" target="_blank" rel="noopener">by Sylent</a></span></p>
</footer>`;

// A page and its foot, as the scroll reaches its bottom: the window of the page as it is, its foot under it; the whole
// foot under the home page (the first visit, the library) and the pages of text, the thin one under a build.
const withFoot = (width, page, { thin = false, bleed = false } = {}) =>
  `<div class="app-window foot-stack" style="width:${width}px">${page}${thin ? thinFoot() : siteFoot({ bleed })}</div>`;
