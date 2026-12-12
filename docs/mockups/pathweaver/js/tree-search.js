// The search in the tree (9a, the owner, 2026-12-12; specs.md, Passive tree): a text typed in the field over
// the top left of the tree lights the passives drawn whose name or a stat holds its words, in a row, each the
// start of a word, whatever the case, the keywords of the game read as they are shown (`[Critical|Critical
// Hit]` found by « crit hit »); the others under a veil; Esc, or the cross, empties it. Opened again by the
// owner on 2026-12-12, for a player who follows a build: the passives found the build takes, now or later,
// ringed, the others found over the veil without a ring, and the field says how many of each; the ring a thin
// white one that pulses slowly with a light glow (the owner's idea), or the ring of amber, on the controls.
//
// The text searched is kept by window (the data-view of its tree), so that each window of the mock-up shows
// its own case; in the application, one text for the page, as the weapon set.
STATE.search = {};

// The words of a text, as a player reads it: the keywords shown by the words after their bar, the case
// ignored, the letters and digits alone.
const shownText = text => text.replace(/\[(?:[^\]|]*\|)?([^\]]*)\]/g, "$1");
const wordsOf = text => shownText(text).toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

// Whether the words typed start words of a line, in a row: « crit hit » finds « Critical Hit », « fire res »
// « Fire Resistance », « bow » not « Crossbow » (the rule measured on the passives of 1.0, specs.md).
function matchesLine(typed, line) {
  for (let start = 0; start + typed.length <= line.length; start++) {
    if (typed.every((word, at) => line[start + at].startsWith(word))) return true;
  }
  return false;
}

// The lines of each passive of a graph, as words: its name, then each stat.
const LINES = new Map();
const linesOf = graph => {
  if (!LINES.has(graph)) {
    LINES.set(graph, graph.info.map(([name, stats]) => [name, ...stats].map(text => wordsOf(TREE.texts[text]))));
  }
  return LINES.get(graph);
};

// The passives found in a graph, as a mask, and how many; kept by graph and text, so that a tree dragged
// doesn't search again at each frame. The class starts are never found.
const FOUND = new Map();
function foundIn(graph, text) {
  const key = `${graph === TREE ? "tree" : "ascendancy"}|${text}`;
  if (!FOUND.has(key)) {
    const typed = wordsOf(text);
    const mask = new Uint8Array(graph.nodes.length);
    let count = 0;
    if (typed.length > 0) {
      for (const [index, lines] of linesOf(graph).entries()) {
        if (TREE.kinds[graph.nodes[index][2]] !== "start" && lines.some(line => matchesLine(typed, line))) {
          mask[index] = 1;
          count++;
        }
      }
    }
    FOUND.set(key, { mask, count });
  }
  return FOUND.get(key);
}
const searching = text => wordsOf(text).length > 0;
const searchOf = view => STATE.search[view] ?? "";

// How many passives are found in the tree, and how many of them the build takes at the level, now or later.
function foundCounts(text) {
  const inBuild = (graph, taken) => {
    const states = treeStates(taken, graph.nodes.length, STATE.level), { mask } = foundIn(graph, text);
    return states.reduce((count, state, index) => count + (state >= 1 && mask[index] === 1 ? 1 : 0), 0);
  };
  return {
    all: foundIn(TREE, text).count + foundIn(TREE.ascendancy, text).count,
    build: inBuild(TREE, TREE.taken) + inBuild(TREE.ascendancy, TREE.ascendancyTaken),
  };
}

// The canvas of the rings that pulse, over the tree and under its controls, made the first time it is needed.
function ringLayer(canvas) {
  let layer = canvas.parentElement.querySelector(".app-tree-found");
  if (!layer) {
    layer = document.createElement("canvas");
    layer.className = "app-tree-found";
    canvas.after(layer);
  }
  const ratio = window.devicePixelRatio || 1;
  layer.width = Math.round(canvas.clientWidth * ratio);
  layer.height = Math.round(canvas.clientHeight * ratio);
  const context = layer.getContext("2d");
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { layer, context };
}

// Draws the passives found over the tree drawn (js/tree.js): the veil over the whole tree, then the passives
// found again, in their state at the level; those the build takes, now or later, ringed: in amber on the tree,
// or thin and white with a glow on the canvas of the rings, which pulses.
function drawFound(canvas, view, states, ascendancyStates) {
  const text = searchOf(canvas.dataset.view);
  const pulse = chosen.searchLook === "pulse";
  const rings = pulse || canvas.parentElement.querySelector(".app-tree-found") ? ringLayer(canvas) : null;
  rings?.layer.classList.toggle("is-pulsing", pulse && searching(text));
  if (!searching(text)) return;
  const context = canvas.getContext("2d");
  context.globalAlpha = Number.parseFloat(token(canvas, "--tree-found-veil")) || 0;
  context.fillStyle = token(canvas, "--tree-surface");
  context.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  context.globalAlpha = 1;
  const number = name => Number.parseFloat(token(canvas, name)) || 0;
  const ringOf = graphStates => (onTree, passives) => {
    const target = pulse ? rings.context : onTree;
    const width = pulse ? number("--search-ring-width") : 2;
    target.beginPath();
    for (const [x, y, radius, index] of passives) {
      if (graphStates[index] < 1) continue;
      target.moveTo(x + radius + 1.5 + width, y);
      target.arc(x, y, radius + 1.5 + width, 0, Math.PI * 2);
    }
    target.strokeStyle = token(canvas, pulse ? "--highlight" : "--tree-found");
    target.lineWidth = width;
    target.shadowBlur = pulse ? number("--search-glow") : 0;
    target.shadowColor = pulse ? token(canvas, "--highlight") : "transparent";
    target.stroke();
    target.shadowBlur = 0;
  };
  drawTree(canvas, TREE, states, view, { clear: false, only: foundIn(TREE, text).mask, ring: ringOf(states) });
  drawTree(canvas, TREE.ascendancy, ascendancyStates, view, { clear: false, only: foundIn(TREE.ascendancy, text).mask, ring: ringOf(ascendancyStates) });
}

// What the field says beside the text: how many passives of the build are found, and of the tree; « None found »
// in italics.
const countWords = ({ all, build }) => (all === 0 ? "None found"
  : `${build === 0 ? "None" : build.toLocaleString("en")} in the build · ${all.toLocaleString("en")} in the tree`);
const LOUPE = '<circle cx="7" cy="7" r="4.2"/><path d="M10.2 10.2 13.5 13.5"/>';

// The field of a tree (js/tree-controls.js): the loupe, the text, the count and the cross that empties it.
function searchField(view) {
  const text = searchOf(view);
  const typed = searching(text);
  return `<label class="ts-field${typed ? " is-typed" : ""}">
    ${icon(14, LOUPE)}
    <input type="search" data-search="${view}" value="${escapeHtml(text)}" placeholder="Search passives" aria-label="Search the passives of the tree" autocomplete="off" spellcheck="false">
    <output class="ts-count app-number${typed && foundCounts(text).all === 0 ? " is-none" : ""}">${typed ? countWords(foundCounts(text)) : ""}</output>
    <button type="button" class="ts-clear" data-action="search-clear" aria-label="Clear the search">${icon(12, ICONS.close)}</button>
  </label>`;
}

// Typing searches at once, without drawing the page again, so that the field keeps the focus: its count and
// its cross change in place, and its tree is drawn again.
function searchFor(input, text) {
  STATE.search[input.dataset.search] = text;
  input.value = text;
  const field = input.closest(".ts-field"), count = field.querySelector(".ts-count");
  const typed = searching(text);
  field.classList.toggle("is-typed", typed);
  count.textContent = typed ? countWords(foundCounts(text)) : "";
  count.classList.toggle("is-none", typed && foundCounts(text).all === 0);
  askDrawing(input.closest(".app-tree").querySelector('canvas[data-tree="main"]'));
}
document.getElementById("sheet").addEventListener("input", event => {
  if (event.target.dataset.search) searchFor(event.target, event.target.value);
});
// Esc empties the field, and leaves the focus in it.
document.getElementById("sheet").addEventListener("keydown", event => {
  if (event.key === "Escape" && event.target.dataset.search) {
    event.preventDefault();
    searchFor(event.target, "");
  }
});
ACTIONS["search-clear"] = element => {
  const input = element.closest(".ts-field").querySelector("input");
  searchFor(input, "");
  input.focus();
  return false;
};
// The width of the ring, its glow and the veil, tuned on their sliders, draw the trees of the search again.
document.getElementById("tabs").addEventListener("input", event => {
  if (!["searchWidth", "searchGlow", "searchVeil"].includes(event.target.dataset.variant)) return;
  for (const canvas of mainTrees()) if (searching(searchOf(canvas.dataset.view))) askDrawing(canvas);
});
