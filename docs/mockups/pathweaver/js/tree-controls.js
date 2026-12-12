// The controls over the tree: the weapon set shown strong, the points and the zoom (2i, the owner,
// 2026-11-19). The bottom bar is T14 · Ghost, of twenty variants: no border, buttons without a box, a
// transparent tile on hover, the set shown in its colour, the counts in the middle; since 2026-12-08 (the
// owner), on a band of 36 px in the shade of the right column at 90 %, with its graph paper, in place of
// its gradient dark at the bottom. The legend at the top (T24 of eleven ways) taken out by the owner
// on 2026-12-08, to lighten the tree: the colours of the sets are those of their switches, and the
// ring of what is new is explained by « New at N » of the Overview.

// What the controls show at the level: the passives shared, those of each set, the ascendancy.
function treeCounts(level) {
  return {
    shared: passivesAt(level, 0).length,
    one: passivesAt(level, 1).length,
    two: passivesAt(level, 2).length,
    ascendancy: TREE.ascendancyTaken.filter(([, low, high]) => appliesAt([low, high], level)).length,
  };
}

const allCounts = c => `${c.shared} points · I ${c.one} · II ${c.two} · Ascendancy ${c.ascendancy}/${ASCENDANCY_POINTS}`;
const setButton = (set, label) =>
  `<button type="button" class="tc-set is-set${set}" data-action="tree-set" data-set="${set}" aria-pressed="${STATE.set === set}">${label}</button>`;
const ZOOM_ICONS = { in: ICONS.plus, out: ICONS.minus, fit: '<path d="M3 6V3h3M10 3h3v3M13 10v3h-3M6 13H3v-3"/>' };
const zoomButton = way => way === "fit"
  ? `<button type="button" class="tc-zoom" data-action="tree-fit" aria-label="Fit the build">${icon(14, ZOOM_ICONS.fit)}</button>`
  : `<button type="button" class="tc-zoom" data-action="tree-zoom" data-zoom="${way}" aria-label="Zoom ${way}">${icon(14, ZOOM_ICONS[way])}</button>`;
const zoomButtons = () => `<span class="tc-group">${zoomButton("out")}${zoomButton("in")}${zoomButton("fit")}</span>`;

// The bottom bar: the sets on the left, the counts in the middle, the zoom on the right, « Stats » before it
// where the stats of the passives are tried (js/passive-stats.js, 10b).
const bottomBar = (c, view) => `<div class="tc-bb graph-paper"><span class="tc-row">
    <span class="tc-group">${setButton(1, "Set I")}${setButton(2, "Set II")}</span>
    <span class="tc-counts app-number app-weak">${allCounts(c)}</span>
    <span class="tc-end">${statsButton(view)}${zoomButtons()}</span></span></div>`;

// The bar at the bottom, the field of the search over the top left of the tree (js/tree-search.js, 9a), and the
// panel of the stats of the passives when it is open (js/passive-stats.js, 10b).
function treeControls(level, view) {
  return `<div class="tc${STATE.setMoved ? " is-moved" : ""}">${bottomBar(treeCounts(level), view)}${searchField(view)}${statsPanel(level, view)}</div>`;
}
