// The tree of the game (5b1): the `tree.json` of the application, at 0.5.5, drawn by js/tree-game.js
// with the passives of the sample build, to settle what the data of the tree left open, each with its
// group of tabs at the top of the page: the links the game curves, the three that follow half a circle,
// the notables behind other passives, the options of a choice of an ascendancy, the links of the
// Pathfinder, those the Smith of Kitava hides and the passives without a link. Every window is dragged
// and zoomed. In the windows of a case, every passive is shown as taken, so that its links read.

const gameTree = (key, width, height, label, { fps = false } = {}) =>
  `<div class="app-tree graph-paper" style="width:${width}px;height:${height}px;flex:none"><canvas class="app-tree-canvas" data-tree="game" data-case="${key}" aria-label="${label}"></canvas>${
    fps ? '<output class="app-fps app-number">Drag or zoom the tree</output>' : ""}</div>`;
const gameCase = (key, label) => [label, gameTree(key, 520, 380, label)];

addSection(() => ["The tree of the game, at 0.5.5: its curved links, and the passives and the links apart (the tabs « Links » to « Without a link » at the top of the page)", [
  ["The sample build at level 72, both weapon sets · the tree of the Tree tab in a window of 1,600 × 1,000 px; drag and zoom it, the counter at the bottom right",
    gameTree("sample", 1600, 800, "The passive tree of the game", { fps: true })],
  gameCase("curves", "Links · a group of chaos passives, its links curved or straight"),
  gameCase("halfAttacks", "Half circles · « Attack Area and Combo » to « Disciplined Training »"),
  gameCase("halfChaos", "Half circles · « Chaos Damage and Duration » to « Lingering Horror »"),
  gameCase("halfCriticals", "Half circles · « Critical Damage » to « Critical Damage »"),
  gameCase("renegade", "Behind others · « Path of the Renegade » waits for three notables, linked to one"),
  gameCase("hollowkeeper", "Behind others · « The Hollowkeeper » waits for two notables, linked to one"),
  gameCase("spiritWalker", "Behind others · « Sacred Unity » of the Spirit Walker waits for three notables, linked to the start"),
  gameCase("deadeye", "Options · the Deadeye of the sample at level 100: « Point Blank » taken, « Far Shot » not"),
  gameCase("pathfinder", "Pathfinder · « Path of the Sorceress » and « Path of the Warrior », each linked to two passives of another class"),
  gameCase("smith", "Smith of Kitava · the twelve notables around « Smith's Masterwork »"),
  gameCase("lone", "Without a link · the five « Sinister Jewel Sockets » and « Desert's Scorn », one of sixteen notables, in the sample, which takes none"),
  gameCase("oracle", "For the record · the passives of the Oracle, in a build of the Oracle, in their own frames of the game"),
]]);
