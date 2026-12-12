// The search in the tree (9a, the owner, 2026-12-12; specs.md, Passive tree): a text typed in the field over
// the top left of the tree lights the passives drawn whose name or a stat holds its words, in a row, each the
// start of a word, whatever the case, the keywords of the game read as they are shown (`[Critical|Critical
// Hit]` found by « crit hit »); the others under a veil, the passives found ringed in amber, how many said in
// the field; Esc, or the cross, empties it.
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
const foundCount = text => foundIn(TREE, text).count + foundIn(TREE.ascendancy, text).count;
const searching = text => wordsOf(text).length > 0;
const searchOf = view => STATE.search[view] ?? "";

// Draws the passives found over the tree drawn (js/tree.js): the veil over the whole tree, then the passives
// found again, in their state at the level, each ringed in amber, inside the ring of what is new.
function drawFound(canvas, view, states, ascendancyStates) {
  const text = searchOf(canvas.dataset.view);
  if (!searching(text)) return;
  const context = canvas.getContext("2d");
  context.globalAlpha = Number.parseFloat(token(canvas, "--tree-found-veil")) || 0;
  context.fillStyle = token(canvas, "--tree-surface");
  context.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  context.globalAlpha = 1;
  const ring = (ringed, passives) => {
    ringed.beginPath();
    for (const [x, y, radius] of passives) {
      ringed.moveTo(x + radius + 2.5, y);
      ringed.arc(x, y, radius + 2.5, 0, Math.PI * 2);
    }
    ringed.strokeStyle = token(canvas, "--tree-found");
    ringed.lineWidth = 2;
    ringed.stroke();
  };
  drawTree(canvas, TREE, states, view, { clear: false, only: foundIn(TREE, text).mask, ring });
  drawTree(canvas, TREE.ascendancy, ascendancyStates, view, { clear: false, only: foundIn(TREE.ascendancy, text).mask, ring });
}

// What the field says beside the text: how many passives are found, « None found » in italics.
const countWords = count => (count === 0 ? "None found" : `${count.toLocaleString("en")} found`);
const LOUPE = '<circle cx="7" cy="7" r="4.2"/><path d="M10.2 10.2 13.5 13.5"/>';

// The field of a tree (js/tree-controls.js): the loupe, the text, the count and the cross that empties it.
function searchField(view) {
  const text = searchOf(view);
  const typed = searching(text);
  return `<label class="ts-field${typed ? " is-typed" : ""}">
    ${icon(14, LOUPE)}
    <input type="search" data-search="${view}" value="${escapeHtml(text)}" placeholder="Search passives" aria-label="Search the passives of the tree" autocomplete="off" spellcheck="false">
    <output class="ts-count app-number${typed && foundCount(text) === 0 ? " is-none" : ""}">${typed ? countWords(foundCount(text)) : ""}</output>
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
  count.textContent = typed ? countWords(foundCount(text)) : "";
  count.classList.toggle("is-none", typed && foundCount(text) === 0);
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
