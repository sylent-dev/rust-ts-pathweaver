// The donations (8 bis, the owner, 2026-12-08): a plain link to the owner's page on Ko-fi, never the button nor the
// widget of Ko-fi, which load a script of its site (docs/ko-fi-usage.md). On the pages of the site, a thin line above
// everything, as on the site of Exile Market; in the viewer, a status bar at the bottom of the page of a build (the
// owner, 2026-12-08: « Support » in the band of the site set aside).

const KO_FI_URL = "https://ko-fi.com/sylentdev";

// The version of the game whose data the website reads (GAME_VERSION in web/), shown by the status bar.
const DATA_VERSION = "0.5.5";

// The line of the pages of the site: « Pathweaver is free. » in the weak grey, then the link in the accent, its
// weight telling it from the text around it, the colour of the text on hover.
const freeLine = () => `<aside class="free-line" aria-label="Support">
  <span>Pathweaver is free.</span>
  <a class="free-line-link" href="${KO_FI_URL}" target="_blank" rel="noopener">Support it on Ko-fi</a>
</aside>`;

// The line above everything in a window of the mock-up: right after the opening tag of its outer element.
const withFreeLine = windowHtml => windowHtml.replace(/>/, `>${freeLine()}`);

// The status bar: the version of the game on the left, « Path of Exile 2 · 0.5.5 » in the weak grey, the game named so
// that it isn't taken for the version of Pathweaver (1 · Calm of six ways from calm to wild, the owner, 2026-12-08;
// the five others in the history of Git); Discord and Support on the right, both in the accent, the colour of the
// text on hover. No line over it, no notice of Grinding Gear Games, which the foot of the pages of the site carries
// (the owner, 2026-12-08). In the colour of the tree and its graph paper, set apart from the dark bar of the tree and
// the right column over it (the owner, 2026-12-08; in their shade, tried and set aside).
const statusBar = () => `<footer class="status-bar graph-paper">
  <span class="status-bar-version">Path of Exile 2 · ${DATA_VERSION}</span>
  <nav class="status-bar-links">
    <a class="status-bar-link" href="${DISCORD_URL}" target="_blank" rel="noopener">Discord</a>
    <a class="status-bar-link" href="${KO_FI_URL}" target="_blank" rel="noopener">Support</a>
  </nav>
</footer>`;

// The page of a build, its whole height, the status bar at its bottom.
const donationWindow = (width, height) =>
  `<div class="app-window app-window-full" style="width:${width}px;height:${height}px">
    ${siteBand()}${buildsBand(width, { builds: BUILDS.open, current: 0, menuOpen: false, action: "" })}
    ${buildHeader()}${levelBand()}${buildTabs("overview")}${overview()}${statusBar()}
  </div>`;
