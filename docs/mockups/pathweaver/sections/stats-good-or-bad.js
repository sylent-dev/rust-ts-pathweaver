// The stats of the passives good or bad for the player (11bis-d, the owner, 2026-12-24): green when a line is good,
// red when it is bad, whatever its words; four looks side by side at level 50, where four lines change, one bad and
// one good though « reduced », then the look chosen above the page, in its place over the tree.

STATE.statsOpen["stats-sense"] = true;

const STATS_LOOKS = VARIANTS.statsLook.options;
const statsLookPanel = look => `<div class="app-window" style="width:300px"><div class="ps-alone is-look-${look}" style="height:620px">${statsHead(50, 1)}<div class="ps-scroll">${statsLines(50, 1)}</div></div></div>`;

addSection(() => ["The stats good or bad for the player: four looks at level 50, where four lines change; the tabs « Stats » above set the look of the whole page", [
  ...Object.entries(STATS_LOOKS).map(([look, name]) => [name, statsLookPanel(look)]),
  [`In its place · the Overview, 960 px: ${STATS_LOOKS[chosen.statsLook]}; move the level, switch the set`,
    `<div class="app-window" style="width:960px">${levelBand()}${buildTabs()}<div class="app-overview">${treePanel(STATE.level, { view: "stats-sense" })}${sideColumn(STATE.level)}</div></div>`],
]]);
