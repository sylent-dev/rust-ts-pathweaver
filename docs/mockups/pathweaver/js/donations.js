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

// The ways to name the version of the game, from calm to wild (the control « Game version »), each saying the game
// or the patch, so that it isn't taken for the version of Pathweaver.
const GAME_VERSIONS = {
  plain: ["Path of Exile 2 · the words of the game, in the weak grey", () => `<span>Path of Exile 2 · ${DATA_VERSION}</span>`],
  tree: ["What the data are: the tree and the items of a patch", () => `<span>Tree and items of patch ${DATA_VERSION}</span>`],
  patch: ["« Patch » small, the number in the colour of the text, in the monospace font",
    () => `<span>PoE 2 patch <span class="sv-number">${DATA_VERSION}</span></span>`],
  tag: ["A tag outlined, its word in capitals, the number beside it",
    () => `<span class="sv-tag">PoE 2</span><span class="sv-number">${DATA_VERSION}</span>`],
  blade: ["A blade of the accent, as the headings of the foot",
    () => `<span class="sv-blade">PoE 2 · ${DATA_VERSION}</span>`],
  rune: ["A passive of the tree as its mark, the patch in the font of the titles, the accent glowing",
    () => `<svg class="sv-rune" width="12" height="12" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.6" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="8" cy="8" r="2.3" fill="currentColor"/></svg><span class="sv-rune-text">Patch ${DATA_VERSION}</span>`],
};

const gameVersion = (key = chosen.gameVersion) => `<span class="status-bar-version is-${key}">${GAME_VERSIONS[key][1]()}</span>`;

// The status bar: the version of the game on the left; Discord and Support on the right, both in the accent, the
// colour of the text on hover. No line over it, no notice of Grinding Gear Games, which the foot of the pages of the
// site carries (the owner, 2026-12-08).
const statusBar = (key = chosen.gameVersion) => `<footer class="status-bar">
  ${gameVersion(key)}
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
