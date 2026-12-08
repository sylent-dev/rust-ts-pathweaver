// 8 bis · The donations (the owner, 2026-12-08; js/donations.js): the line of the pages of the site; in the viewer, a
// status bar at the bottom of the page of a build, Discord and Support on its right, the version of the game on its
// left, shown in the way the control « Game version » chooses, every way side by side under it.

const barStrip = (width, key) => `<div class="app-window" style="width:${width}px">${statusBar(key)}</div>`;

addSection(() => ["8 bis · The donations: « Pathweaver is free. » on the pages of the site, a status bar in the viewer", [
  ["The viewer: the status bar at its bottom, the version of the game as « Game version » chooses (1,440 × 1,000)", donationWindow(1440, 1000)],
  ...Object.entries(GAME_VERSIONS).map(([key, [label]]) =>
    [`${VARIANTS.gameVersion.options[key]} · ${label} (960 px)`, barStrip(960, key)]),
  ["The first visit: the line above everything, the brand and the links floating under it", withFreeLine(dropHome({ foot: true }))],
  ["The library: the line over the band of the site", withFreeLine(libraryHome({ builds: LIBRARY.slice(0, 5) }))],
  ["The FAQ: the line over the page of text", withFreeLine(textWindow(true, faqArticle()))],
]]);
