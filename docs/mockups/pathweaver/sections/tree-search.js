// The search in the tree (step 9a; specs.md, Passive tree): the field, its count, Esc and nothing found, in
// the Overview and the Tree tab, and the look of a passive found on the whole tree at its real size. Type in
// any field: the search runs on the passives of the mock-up (an older tree than 1.0, so its counts differ).
// Open: the place of the field, the rule, the look of a passive found (the controls at the top of the page).

Object.assign(STATE.search, { "search-overview": "life", "search-tab": "crit hit", "search-none": "zzz", "search-empty": "", "search-real": "life" });

addSection(() => ["The search in the tree: type in a field, Esc or the cross empties it; the controls at the top: place, rule, look, colour, veil", [
  ["The Overview · 960 px: « life »", `<div class="app-window" style="width:960px">${levelBand()}${buildTabs()}<div class="app-overview">${treePanel(STATE.level, { view: "search-overview" })}${sideColumn(STATE.level)}</div></div>`],
  ["The Tree tab · 960 px: « crit hit »", `<div class="app-window" style="width:960px">${levelBand()}${buildTabs("tree")}${treeTab({ view: "search-tab" })}</div>`],
  ["Nothing found · the Overview, 960 px", `<div class="app-window" style="width:960px">${levelBand()}${buildTabs()}<div class="app-overview">${treePanel(STATE.level, { view: "search-none" })}${sideColumn(STATE.level)}</div></div>`],
  ["At rest, the field empty · the Overview, 960 px", `<div class="app-window" style="width:960px">${levelBand()}${buildTabs()}<div class="app-overview">${treePanel(STATE.level, { view: "search-empty" })}${sideColumn(STATE.level)}</div></div>`],
  [`At its real size · the Tree tab, 1,600 × 1,000 px, « life »; drag or zoom it, the counter at the bottom right`,
    `<div class="app-window app-window-full" style="width:1600px;height:1000px">${appBar(1600)}${buildHeader()}${levelBand()}${buildTabs("tree")}${treeTab({ view: "search-real", fps: true })}</div>`],
]]);
