// The stats of the passives (10b, open; specs.md, Passive tree, the rule of 10a): their place on the page, chosen
// with « Stats » at the top of the page, a panel opened from the bar of the tree or a block always shown beside the
// tree of the Tree tab; the order of the lines and the mark of those changed at the level beside it. Move the level
// and switch the weapon set: the lines are those of the passives of the build at the level, added up. The phone
// page shows no build (2m), so no stats: nothing to draw there.

Object.assign(STATE.statsOpen, { "stats-overview": true, "stats-tab": true, "stats-wide": true });

addSection(() => ["The stats of the passives: « Stats » at the top of the page for their place, a panel on demand or a block always shown; move the level, switch the set", [
  [chosen.statsPlace === "panel" ? "The Overview · 960 px: « Stats » in the bar of the tree opens the panel" : "The Overview · 960 px: unchanged, its right column has no room left",
    `<div class="app-window" style="width:960px">${levelBand()}${buildTabs()}<div class="app-overview">${treePanel(STATE.level, { view: "stats-overview" })}${sideColumn(STATE.level)}</div></div>`],
  [chosen.statsPlace === "panel" ? "The Tree tab · 960 px: the panel open" : "The Tree tab · 960 px: the block at the right of the tree",
    `<div class="app-window" style="width:960px">${levelBand()}${buildTabs("tree")}${treeTab({ view: "stats-tab" })}</div>`],
  ["The Tree tab · 1,600 × 1,000 px",
    `<div class="app-window app-window-full" style="width:1600px;height:1000px">${appBar(1600)}${buildHeader()}${levelBand()}${buildTabs("tree")}${treeTab({ view: "stats-wide" })}</div>`],
  ["No passive taken at the level: at 1", `<div class="app-window" style="width:300px"><div class="ps-alone">${statsHead(1, STATE.set)}<div class="ps-scroll">${statsLines(1)}</div></div></div>`],
]]);
