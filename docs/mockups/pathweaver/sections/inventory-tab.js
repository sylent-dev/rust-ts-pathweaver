// The Inventory tab (2k2): H1, the drawing and the detail of the slot chosen, at the level of the band
// (◀ ▶), then on two cases of the corpus: the most hints, an Amazon at 40 (13 hints, 17 to come at 65); a
// campaign of free texts at 32, three hints one after the other on the weapon of set I.

const inventoryTabWindow = (band, level, source, options) =>
  `<div class="app-window" style="width:960px">${band ? levelBand() : ""}${buildTabs("inventory")}${inventoryTab(level, source, options)}</div>`;

// The build shown, with two slots of ids the drawing doesn't have (the code review of 6g2, 2026-12-05): a charm
// in Trinket2 the game data don't know (as in the inventory of the Overview, sections/inventory.js), and a free
// text of its author in a slot invented, Pocket1.
BUILDS.inventories.unplaced = [
  ...SHOWN.slots,
  { id: "Trinket2", x: 0, y: 0, levels: [1, 100], unique: "", base: "Golden Charm", note: "", unknown: true },
  { id: "Pocket1", x: 0, y: 0, levels: [1, 100], unique: "", base: "A lucky coin", note: "<grey>{Keep it for the vendor.}" },
];

addSection(() => [`The Inventory tab: H1 cut in two, a click on a slot or a line shows its hint on the right; the hints to come in tiles under « Upcoming » (H2), in a block of their own; a free text of its author in a small box, a grey sticky note (2k2c): the campaign at 32`, [
  [`At the level of the band: ◀ ▶, the track or ← →`, inventoryTabWindow(true, STATE.level)],
  ["An Amazon at 40: the most hints of the corpus, 13 at the level, 17 to come at 65", inventoryTabWindow(false, 40, "replaced")],
  ["A campaign at 32: free texts, three hints one after the other on the weapon of set I", inventoryTabWindow(false, 32, "campaign")],
  ["Two slots the drawing has no place for, under it: a click on a line shows its hint, its box edged as a slot (Pocket1 chosen here)",
    inventoryTabWindow(false, 70, "unplaced", { pick: "Pocket1:0" })],
]]);
