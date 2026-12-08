// The foot of the site (4bis2; the owner, 2026-11-30): under the first visit and the pages of text, at the
// bottom of their scroll; none under the library (8 bis, its status bar) nor the page of a build, a tool
// whose band holds its links (the owner, 2026-11-30: a thin line there, then none; the thin line whole
// at commit fbdea00 and in the history of this branch); its links sorted under four headings, in the art direction
// of the foot of Exile Market (the owner, 2026-11-30, from its screenshot: its blades, a shade darker
// than the page, the mark in a large watermark cut by the edge, the notice on one line), on graph
// paper; under them, the notice of Grinding Gear Games on one line
// (its developer docs, Third-Party Notice: every public application), and on the right the brand over
// « by Sylent », on the line of the notice (the owner, 2026-11-30); no way back to the top (set aside by
// the owner, 2026-11-30: the home pages are short).
// Tuned by the owner on the sliders of a panel (2026-11-30): the triangles of the mark for its paper, without the fluid,
// which the page above has; the mark in the watermark, the name alone beside the notice, a shade of half black in the
// page, a fade of 160 px (css/site-foot.css).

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
  ["Legal", [{ label: "Legal notice" }, { label: "License AGPL 3.0", href: `${REPOSITORY_URL}#license`, outside: true }]],
  ["Project", [{ label: "Source code", href: REPOSITORY_URL, outside: true }, { label: "What's next", action: "next-toggle" }]],
  ["Other tools", [{ label: "Exile Market", href: EXILE_MARKET_URL, outside: true }]],
];

// `bleed`: the paper of the page above (.home-drop, .site-paper) running on over the top of the foot and fading (the
// owner, 2026-11-30: a softer edge), in the phase of its lines, measured once drawn (bleedPhases).
const siteFoot = ({ bleed = false } = {}) => `<footer class="site-foot graph-paper">
  ${bleed ? `<div class="foot-bleed" aria-hidden="true"></div>
    <canvas class="foot-bleed-fluid" aria-hidden="true"></canvas>` : ""}
  <div class="foot-mark" aria-hidden="true">${logoMark(300)}</div>
  <div class="foot-row">${FOOT_COLUMNS.map(([heading, links]) => `<div class="foot-column">
    <h2 class="foot-heading"><span>${heading}</span></h2>
    <ul>${links.map(link => `<li>${footLink(link)}</li>`).join("")}</ul>
  </div>`).join("")}</div>
  <p class="foot-brand"><span class="logo-name">Pathweaver</span>
    <a class="foot-by" href="${SYLENT_URL}" target="_blank" rel="noopener">by Sylent</a></p>
  <p class="foot-notice">${GGG_NOTICE}</p>
</footer>`;

// The paper of the page over its foot goes on from where its lines stop. Its paper: the page itself (.home-drop,
// .site-paper: a tile of --home-grid from its corner), or else the graph paper of its last block (a tile of
// --texture-size, shifted by an eighth, css/textures.css; the library until 8 bis). Measured once drawn: a page of text only knows its
// height then.
const modulo = (value, tile) => ((value % tile) + tile) % tile;
function bleedPhases() {
  for (const bleed of document.querySelectorAll(".foot-bleed")) {
    const foot = bleed.closest(".site-foot");
    const page = foot.previousElementSibling;
    const own = getComputedStyle(page).getPropertyValue("--home-grid");
    const paper = own ? page : [...page.querySelectorAll(".graph-paper")].at(-1);
    const tile = parseFloat(own || getComputedStyle(paper).getPropertyValue("--texture-size"));
    const shift = own ? 0 : tile / 8;
    const [from, to] = [paper.getBoundingClientRect(), foot.getBoundingClientRect()];
    bleed.style.setProperty("--bleed-tile", `${tile}px`);
    bleed.style.setProperty("--bleed-x", `${modulo(from.left + shift - to.left, tile)}px`);
    bleed.style.setProperty("--bleed-y", `${modulo(from.top + shift - to.top, tile)}px`);
  }
}
AFTER_RENDER.push(bleedPhases);

// The watermark on the triangles of the paper (the owner, 2026-11-30: its edges on their lines): the mark and the
// paper share their angles, so its outer triangle, four triangles of the paper wide, is laid with its top left corner
// on a crossing of the paper; its three outer edges then run on lines of the paper. The paper: a triangle 96 px wide,
// a row every 96 × √3 / 2, its crossings from 12 px left on the first row, half a triangle further on every other row
// (css/site-foot.css). The corner chosen is the crossing nearest to where the mark was placed by eye: its middle at
// 76 % of the width, 42 % of it under the bottom edge, 300 px wide (now 270, so that its triangle is four wide).
const PAPER_TRIANGLE = 96, PAPER_ROW = PAPER_TRIANGLE * Math.sqrt(3) / 2, PAPER_LEFT = 12, MARK_TRIANGLES = 4;
function markOnPaper() {
  const outer = 2 * (LOGO_MARK.bar + LOGO_MARK.gap);   // the outer ring of the mark (js/logo-mark.js), from its centre
  const points = logoPolygons(LOGO_MARK.bar, LOGO_MARK.gap).flat();
  const [left, right] = [Math.min(...points.map(([x]) => x)), Math.max(...points.map(([x]) => x))];
  const [top, bottom] = [Math.min(...points.map(([, y]) => y)), Math.max(...points.map(([, y]) => y))];
  const box = Math.max(right - left, bottom - top);   // the square of logoMark(), the mark in its middle
  const scale = MARK_TRIANGLES * PAPER_TRIANGLE / (2 * Math.sqrt(3) * outer);   // px per unit of the mark
  const size = box * scale;
  // The top left corner of the outer triangle, from the corner of the square, in px.
  const cornerX = (-Math.sqrt(3) * outer - (left + right - box) / 2) * scale;
  const cornerY = (-outer - (top + bottom - box) / 2) * scale;
  for (const mark of document.querySelectorAll(".foot-mark")) {
    const foot = mark.closest(".site-foot");
    const [x, y] = [foot.clientWidth * .76 - size / 2 + cornerX, foot.clientHeight - size * .08 - size / 2 + cornerY];
    const row = Math.round(y / PAPER_ROW);
    const shift = PAPER_LEFT + (row % 2 ? PAPER_TRIANGLE / 2 : 0);
    const column = Math.round((x - shift) / PAPER_TRIANGLE);
    Object.assign(mark.style, { width: `${size}px`, height: `${size}px`, bottom: "auto", translate: "none",
      left: `${shift + column * PAPER_TRIANGLE - cornerX}px`, top: `${row * PAPER_ROW - cornerY}px` });
  }
}
AFTER_RENDER.push(markOnPaper);
// The fonts change the heights of the pages and of the feet once loaded: measured again then.
document.fonts.ready.then(() => { bleedPhases(); markOnPaper(); });

// A page and its foot in a window of 900 px (the owner, 2026-12-01, 4bis6: « comme un sticky footer »): the page
// takes the height its foot leaves it, the foot at the bottom of the window; a longer page pushes it under (css/site-foot.css).
const withFoot = (width, page, { bleed = false } = {}) =>
  `<div class="app-window foot-stack" style="width:${width}px;min-height:${HOME_HEIGHT}px">${page}${siteFoot({ bleed })}</div>`;
