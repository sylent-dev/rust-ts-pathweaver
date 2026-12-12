// The stats of the passives (10b, the owner, 2026-12-13; specs.md, Passive tree, the rule of 10a): a panel opened on
// demand from « Stats » in the bar of the tree, the lines changed at the level first and in the accent. Move the
// level and switch the weapon set: the lines are those of the passives of the build at the level, added up. The
// phone page shows no build (2m), so no stats.

Object.assign(STATE.statsOpen, { "stats-overview": true, "stats-tab": true, "stats-wide": true });

addSection(() => ["The stats of the passives: « Stats » in the bar of the tree opens them; move the level, switch the set", [
  ["The Overview · 960 px: the panel open over the right of the tree",
    `<div class="app-window" style="width:960px">${levelBand()}${buildTabs()}<div class="app-overview">${treePanel(STATE.level, { view: "stats-overview" })}${sideColumn(STATE.level)}</div></div>`],
  ["The Tree tab · 960 px: the panel open",
    `<div class="app-window" style="width:960px">${levelBand()}${buildTabs("tree")}${treeTab({ view: "stats-tab" })}</div>`],
  ["The Tree tab · 1,600 × 1,000 px",
    `<div class="app-window app-window-full" style="width:1600px;height:1000px">${appBar(1600)}${buildHeader()}${levelBand()}${buildTabs("tree")}${treeTab({ view: "stats-wide" })}</div>`],
  ["No passive taken at the level: at 1", `<div class="app-window" style="width:300px"><div class="ps-alone">${statsHead(1, STATE.set)}<div class="ps-scroll">${statsLines(1)}</div></div></div>`],
]]);
