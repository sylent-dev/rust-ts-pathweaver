// The slots the drawing has no place for, in the Inventory tab (6g2, the code review of 2026-12-05): the
// tab opens no card on hover, so a line of the list under the drawing becomes a button that shows its hint
// in the box. How the line shown is marked, three proposals (unplacedMark in js/page.js): 1, its box edged
// in the accent as a slot of the drawing, which flashes once; 2, the line bluish and its name in bold, as
// the tile shown of « Upcoming »; 3, the whole line edged in the accent, which flashes once.

// The build shown, with two slots of ids the drawing doesn't have: a charm in Trinket2 the game data don't
// know (as in the inventory of the Overview, sections/inventory.js), and a free text of its author in a slot
// invented, Pocket1.
BUILDS.inventories.unplaced = [
  ...SHOWN.slots,
  { id: "Trinket2", x: 0, y: 0, levels: [1, 100], unique: "", base: "Golden Charm", note: "", unknown: true },
  { id: "Pocket1", x: 0, y: 0, levels: [1, 100], unique: "", base: "A lucky coin", note: "<grey>{Keep it for the vendor.}" },
];

// A window of the tab with this case, its marks those of a proposal; `pick`, the line shown given.
const unplacedWindow = (mark, band, pick) =>
  `<div class="unplaced-mark-${mark}"><div class="app-window" style="width:960px">${band ? levelBand() : ""}${buildTabs("inventory")}${inventoryTab(band ? STATE.level : 70, "unplaced", pick ? { pick } : {})}</div></div>`;

addSection(() => [`The slots the drawing has no place for, in the Inventory tab: a click on a line shows its hint in the box; the line shown marked, 1, 2 or 3 (tabs « Line shown » at the top)`, [
  [`Proposal ${chosen.unplacedMark} at the level of the band: click « Pocket1 » or « Trinket2 » under the drawing, then a slot of the drawing, then the line again`, unplacedWindow(chosen.unplacedMark, true)],
  ["1 · Its box edged in the accent, as a slot of the drawing; it flashes once when chosen", unplacedWindow(1, false, "Pocket1:0")],
  ["2 · The line bluish, its name in bold, as the tile shown of « Upcoming »; no flash", unplacedWindow(2, false, "Pocket1:0")],
  ["3 · The whole line edged in the accent; it flashes once when chosen", unplacedWindow(3, false, "Pocket1:0")],
]]);
