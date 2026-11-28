// The window of « N changes » bounded (4h5, the review of 4h4): a file of a stranger made to cost, of 1 MB, whose
// skill takes 139,797 supports at level 2, each a line, drawn in 8.4 s. The core sends the first 200 lines and
// counts the others; the window draws them, then « and 139,597 more changes »; its title keeps the whole count,
// « N changes » too or in thousands, past 9,999, whose words leave its block of 84 pixels. The supports of such a file are named by ids the game data don't know (« 1a2b »).

const BOUND_SUPPORTS = 139797;
BUILDS.changes.bound = {
  name: "Large",
  levels: {
    2: {
      count: BOUND_SUPPORTS,
      more: BOUND_SUPPORTS - CHANGES_SHOWN,
      skills: { added: [], removed: [] },
      supports: {
        added: Array.from({ length: CHANGES_SHOWN }, (_, number) =>
          ({ name: number.toString(16), colour: "b", kind: "support", lineage: false, note: "", skill: "s" })),
        removed: [],
      },
      passives: { taken: 0, set1: 0, set2: 0, ascendancy: 0, givenBack: 0, notes: {} },
      gear: { added: [], replaced: [], removed: [] },
      notes: [],
    },
  },
};

addSection(() => ["The window of « N changes » bounded: 200 lines, then « and N more changes », for a file made to cost", [
  ["139,797 supports at level 2, the window scrolled to its end (the tabs « And N more » and « Past 9,999 » at the top)",
    `<div class="changes-bound">${changesCase("bound", "a file made to cost")}</div>`],
]]);

// The window of the case opens at its end, where its last line is.
AFTER_RENDER.push(() => {
  for (const window of document.querySelectorAll(".changes-bound .app-changes-window")) window.scrollTop = window.scrollHeight;
});
