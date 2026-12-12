// The tree of the game (5b1, the owner, 2026-12-05): the `tree.json` of the application, at 1.0.0 since
// the game data of 1.0 (1b; its cases chosen at 0.5.5, docs/backlog.md), drawn by js/tree-game.js with the passives of the sample build; the reference of the links, which
// the other windows draw straight on the tree of 0.5.2. The links curved as the game curves them,
// three of them along half a circle; the ascendancy at the centre, the options of a choice small
// passives beside their notable, without the links the game hides (the Smith of Kitava) nor those to
// the rest of the tree (the Pathfinder); no passive without a link, the sample taking none. Every
// window is dragged and zoomed. In the windows of a case, every passive is drawn as taken, so that
// its links read.

const gameTree = (key, width, height, label, { fps = false } = {}) =>
  `<div class="app-tree graph-paper" style="width:${width}px;height:${height}px;flex:none"><canvas class="app-tree-canvas" data-tree="game" data-case="${key}" aria-label="${label}"></canvas>${
    fps ? '<output class="app-fps app-number">Drag or zoom the tree</output>' : ""}</div>`;
const gameCase = (key, label) => [label, gameTree(key, 520, 380, label)];

addSection(() => ["The tree of the game, at 1.0.0: its links curved, the ascendancy at the centre without the links the game hides", [
  ["The sample build at level 72, both weapon sets · the tree of the Tree tab in a window of 1,600 × 1,000 px; drag and zoom it, the counter at the bottom right",
    gameTree("sample", 1600, 800, "The passive tree of the game", { fps: true })],
  gameCase("curves", "Curved links · a group of chaos passives"),
  gameCase("halfAttacks", "Half a circle · « Disciplined Training » to « Attack Area and Combo »"),
  gameCase("halfChaos", "Half a circle · « Lingering Horror » to « Chaos Damage and Duration »"),
  gameCase("halfCriticals", "Half a circle · « Critical Damage » to « Critical Damage »"),
  gameCase("deadeye", "The options of a choice · the Deadeye of the sample at level 100: « Point Blank » taken, « Far Shot » not"),
  gameCase("pathfinder", "The Pathfinder · « Path of the Sorceress » and « Path of the Warrior » without their links to the passives of other classes"),
  gameCase("smith", "The Smith of Kitava · the twelve notables around « Smith's Masterwork », their links hidden as in the game"),
  gameCase("oracle", "The passives of the Oracle, in a build of the Oracle, in their own frames of the game"),
]]);
