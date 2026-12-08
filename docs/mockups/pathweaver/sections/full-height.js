// The owner's feedback of 2026-12-07 (5c8, 5c9): ◀ and ▶, and ← and →, go to the lowest level the build covers
// before its first marker and to the highest after its last; the card of a passive on the tree goes as soon as the
// pointer leaves the passive, and lets the pointer through to the passives under it; a tab of a build takes the whole
// height of the window under the bands, at least 640 px, the drawer of the inventory at the bottom of the column.
// Two windows of a screen of 2,560 × 1,440 less the browser: the Overview, then the Skills tab.

const fullWindow = (tab, body) =>
  `<div class="app-window app-window-full" style="width:1920px;height:1300px">${appBar(1920)}${buildHeader()}${levelBand()}${buildTabs(tab)}${body}</div>`;

addSection(() => ["The arrows to the ends of the track, the card of the tree that goes at once, a tab the whole height", [
  ["Overview · 1,920 × 1,300: ◀ before the first marker goes to 1, ▶ after the last to 100; hover a passive then leave it; the inventory at the bottom", fullWindow("overview", overview())],
  ["Skills · the same window: the tab takes the height too", fullWindow("skills", skillsTab(STATE.level))],
]]);
