// The warnings bounded (4i2b, the review of 4i2): a file of a stranger made to cost, of 1 MB, writes 30,950
// supports of an interval that can't be read (`[]`), each a line of the panel, or one interval of 524,000 numbers.
// Each part draws its first 200 lines, then « and N more »; its title and « N warnings » count them all; an interval
// written is cut after its first three numbers, « [1, 2, 3, …] ». The supports of such a file are named by ids the
// game data don't know (« 1f »).

const BOUND_INVALID = 30950;
BUILDS.abouts.bound = {
  ...BUILDS.abouts.warnings,
  warnings: [
    { part: "interval", id: "Metadata/Items/Gems/SupportGemBrutality", name: "Brutality", where: "Rolling Slam", written: Array.from({ length: 524000 }, (_, number) => number + 1) },
    ...Array.from({ length: 199 }, (_, number) => ({ part: "interval", id: number.toString(16), where: "s", written: [] })),
  ],
  more: { interval: BOUND_INVALID + 1 - 200 },
};

const boundHeader = () => {
  const about = BUILDS.abouts.bound;
  return buildHeader(about, abWarningCount(about), { name: about.file, size: abSize(about.size) });
};

addSection(() => ["The warnings bounded: 200 lines a part, then « and N more », for a file made to cost", [
  ["30,951 intervals that can't be read, one of 524,000 numbers: the panel scrolled to its end",
    `<div class="warnings-bound app-window" style="width:960px">${boundHeader()}${buildTabs("about")}${aboutTab(STATE.level, "bound")}</div>`],
]]);

// The About tab of the case opens at its end, where « and N more » is.
AFTER_RENDER.push(() => {
  for (const tab of document.querySelectorAll(".warnings-bound .app-about-tab")) tab.scrollTop = tab.scrollHeight;
});
