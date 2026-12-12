// The Tree tab: the tree in the whole window, without the right column (the frame « 960 px · Tree » of
// the wireframe, the owner, 2026-11-19), its controls as on the Overview; drawn whole in 2k. Options of
// treePanel (js/overview.js). Where the stats of the passives are tried as a block always shown, their column
// at its right (js/passive-stats.js, 10b).

function treeTab(options) {
  return `<div class="app-tree-tab">${treePanel(STATE.level, options)}${statsColumn(STATE.level, options?.view ?? "page")}</div>`;
}
