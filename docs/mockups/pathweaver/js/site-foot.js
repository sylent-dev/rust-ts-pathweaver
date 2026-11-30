// The foot of the site (4bis2; the owner, 2026-11-30): under every page, the page of a build
// included, at the bottom of its scroll; its links sorted under four headings, as the foot of
// Exile Market (its structure, not its blades), on the graph paper of the blocks; then a last row,
// the notice of Grinding Gear Games on the left (its developer docs, Third-Party Notice: every
// public application), the brand and « by Sylent » on the right.
// Open decisions: the look of the headings (footHeading, 1 to 4) and the fluid on its graph paper
// (footFluid).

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
  ["Other tools", [{ label: "Exile Market", href: EXILE_MARKET_URL, outside: true, note: "A price checker" }]],
];

const siteFoot = () => `<footer class="site-foot graph-paper" data-heading="${chosen.footHeading}" ${chosen.footFluid === "on" ? "data-home-fluid" : ""}>
  <div class="foot-columns">${FOOT_COLUMNS.map(([heading, links]) => `<div class="foot-column">
    <h2 class="foot-heading"><span>${heading}</span></h2>
    <ul>${links.map(link => `<li>${footLink(link)}${link.note ? `<span class="foot-note">${link.note}</span>` : ""}</li>`).join("")}</ul>
  </div>`).join("")}</div>
  <div class="foot-end">
    <p class="foot-notice">${GGG_NOTICE}</p>
    <p class="foot-brand"><span class="foot-name">${logoMark(22)}<span class="logo-name">Pathweaver</span></span>
      <a class="foot-by" href="${SYLENT_URL}" target="_blank" rel="noopener">by Sylent</a></p>
  </div>
</footer>`;

// A page and its foot, as the scroll reaches its bottom: the window of the page as it is, its foot under it.
const withFoot = (width, page) => `<div class="app-window foot-stack" style="width:${width}px">${page}${siteFoot()}</div>`;
