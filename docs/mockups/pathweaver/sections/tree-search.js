// The search in the tree (9a, the owner, 2026-12-12; specs.md, Passive tree): the field over the top left of
// the tree, its count, Esc and nothing found, in the Overview and the Tree tab, and the passives found on the
// whole tree at its real size. Type in any field: the search runs on the passives of the mock-up (an older tree
// than 1.0, so its counts differ from the website's). A window where the build takes none of the passives found.

Object.assign(STATE.search, { "search-overview": "spell", "search-tab": "crit hit", "search-outside": "minion", "search-none": "zzz", "search-real": "energy shield" });

addSection(() => ["The search in the tree: type in the field over the tree, Esc or the cross empties it; the passives the build takes ringed, the others found over the veil", [
  ["The Overview · 960 px: « spell »", `<div class="app-window" style="width:960px">${levelBand()}${buildTabs()}<div class="app-overview">${treePanel(STATE.level, { view: "search-overview" })}${sideColumn(STATE.level)}</div></div>`],
  ["The Tree tab · 960 px: « crit hit »", `<div class="app-window" style="width:960px">${levelBand()}${buildTabs("tree")}${treeTab({ view: "search-tab" })}</div>`],
  ["Nothing in the build · the Overview, 960 px: « minion », found over the veil without a ring", `<div class="app-window" style="width:960px">${levelBand()}${buildTabs()}<div class="app-overview">${treePanel(STATE.level, { view: "search-outside" })}${sideColumn(STATE.level)}</div></div>`],
  ["Nothing found · the Overview, 960 px", `<div class="app-window" style="width:960px">${levelBand()}${buildTabs()}<div class="app-overview">${treePanel(STATE.level, { view: "search-none" })}${sideColumn(STATE.level)}</div></div>`],
  [`At its real size · the Tree tab, 1,600 × 1,000 px, « energy shield »; drag or zoom it, the counter at the bottom right`,
    `<div class="app-window app-window-full" style="width:1600px;height:1000px">${appBar(1600)}${buildHeader()}${levelBand()}${buildTabs("tree")}${treeTab({ view: "search-real", fps: true })}</div>`],
]]);
