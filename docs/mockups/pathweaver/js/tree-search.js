// The search in the tree (step 9a; specs.md, Passive tree): a text typed in a field lights the passives
// drawn whose name or stats hold it, whatever the case, the keywords of the game read as they are shown
// (`[Critical|Critical Hit]` found by « crit hit »), with the number found; Esc, or the cross, empties it.
// Open on the page: the place of the field, the rule that matches, the look of a passive found (its
// marks, their colour, the veil over the rest of the tree), each on its own control (js/page.js).
//
// The text searched is kept by window (the data-view of its tree), and only the windows that have one
// show the field: the other sections stay as they were decided.
STATE.search = {};

// The words of a text, as a player reads it: the keywords shown by the words after their bar, the
// case ignored, the letters and digits alone.
const shownText = text => text.replace(/\[(?:[^\]|]*\|)?([^\]]*)\]/g, "$1");
const wordsOf = text => shownText(text).toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

// The rules measured on the passives of 1.0 (step 9a): « row », each word typed starts a word of a line,
// in a row (« crit hit » finds « Critical Hit », « attack speed » misses « Attack and Cast Speed »);
// « line », each word typed starts a word of the same line, in any order (« Attack and Cast Speed »
// found, but also « Hits against you have reduced Critical Damage Bonus » for « crit hit »).
const MATCHES = {
  row: (typed, line) => {
    for (let start = 0; start + typed.length <= line.length; start++) {
      if (typed.every((word, at) => line[start + at].startsWith(word))) return true;
    }
    return false;
  },
  line: (typed, line) => typed.every(word => line.some(found => found.startsWith(word))),
};

// The lines of each passive of a graph, as words: its name, then each stat.
const LINES = new Map();
const linesOf = graph => {
  if (!LINES.has(graph)) {
    LINES.set(graph, graph.info.map(([name, stats]) => [name, ...stats].map(text => wordsOf(TREE.texts[text]))));
  }
  return LINES.get(graph);
};

// The passives found in a graph, as a mask, and how many; kept by graph, rule and text, so that a tree
// dragged doesn't search again at each frame.
const FOUND = new Map();
function foundIn(graph, text) {
  const key = `${graph === TREE ? "tree" : "ascendancy"}|${chosen.searchRule}|${text}`;
  if (!FOUND.has(key)) {
    const typed = wordsOf(text), match = MATCHES[chosen.searchRule];
    const mask = new Uint8Array(graph.nodes.length);
    let count = 0;
    if (typed.length > 0) {
      for (const [index, lines] of linesOf(graph).entries()) {
        if (TREE.kinds[graph.nodes[index][2]] !== "start" && lines.some(line => match(typed, line))) {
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

// The look of a passive found, read from the controls: a ring hugging it, inside that of what is new, a
// halo behind it, and a veil over the rest of the tree.
const SEARCH_COLOURS = { amber: "#f5b942", white: "#ffffff", teal: "#2dd4bf", rose: "#fb7185" };
function searchMarks() {
  const colour = SEARCH_COLOURS[chosen.searchColour];
  const look = chosen.searchLook;
  return {
    ring: look.includes("ring") ? (context, passives) => {
      context.beginPath();
      for (const [x, y, radius] of passives) {
        context.moveTo(x + radius + 2.5, y);
        context.arc(x, y, radius + 2.5, 0, Math.PI * 2);
      }
      context.strokeStyle = colour;
      context.lineWidth = 2;
      context.stroke();
    } : null,
    halo: look.includes("halo") ? (context, passives) => {
      context.beginPath();
      for (const [x, y, radius] of passives) {
        context.moveTo(x + radius * 1.9, y);
        context.arc(x, y, radius * 1.9, 0, Math.PI * 2);
      }
      context.globalAlpha = 0.4;
      context.fillStyle = colour;
      context.fill();
      context.globalAlpha = 1;
    } : null,
  };
}

// Draws the passives found over the tree drawn (js/tree.js): the veil over the whole tree, then the
// passives found again, in their state at the level, with their marks.
function drawFound(canvas, view, states, ascendancyStates) {
  const text = STATE.search[canvas.dataset.view];
  if (!text || wordsOf(text).length === 0) return;
  const context = canvas.getContext("2d");
  const veil = Number(chosen.searchVeil) / 100;
  if (veil > 0) {
    context.globalAlpha = veil;
    context.fillStyle = token(canvas, "--tree-surface");
    context.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    context.globalAlpha = 1;
  }
  const marks = searchMarks();
  drawTree(canvas, TREE, states, view, { clear: false, only: foundIn(TREE, text).mask, marks });
  drawTree(canvas, TREE.ascendancy, ascendancyStates, view, { clear: false, only: foundIn(TREE.ascendancy, text).mask, marks });
}

// What the field says beside the text: how many passives are found, « None found » in the weak grey.
const countWords = count => (count === 0 ? "None found" : `${count.toLocaleString("en")} found`);
const LOUPE = '<circle cx="7" cy="7" r="4.2"/><path d="M10.2 10.2 13.5 13.5"/>';

// The field of a window, empty for a window without a search: the loupe, the text, the count and the
// cross that empties it.
function searchField(view) {
  if (!(view in STATE.search)) return "";
  const text = STATE.search[view];
  const typed = wordsOf(text).length > 0;
  return `<label class="ts-field is-${chosen.searchPlace}${typed ? " is-typed" : ""}">
    ${icon(14, LOUPE)}
    <input type="search" data-search="${view}" value="${escapeHtml(text)}" placeholder="Search passives" aria-label="Search the passives of the tree" autocomplete="off" spellcheck="false">
    <output class="ts-count app-number${typed && foundCount(text) === 0 ? " is-none" : ""}">${typed ? countWords(foundCount(text)) : ""}</output>
    <button type="button" class="ts-clear" data-action="search-clear" data-view="${view}" aria-label="Clear the search">${icon(12, ICONS.close)}</button>
  </label>`;
}

// The field over the tree, at its top left or right (js/overview.js); or, with « A loupe in the bar », a
// button before the zoom (js/tree-controls.js) that opens the field in place of the counts, until it is
// emptied and closed (Esc on an empty field, or the cross).
STATE.searchOpen = {};
const loupe = () => chosen.searchPlace === "loupe";
const searchShownInBar = view => loupe() && view in STATE.search && (STATE.searchOpen[view] || wordsOf(STATE.search[view]).length > 0);
const searchInBar = view => (loupe() && view in STATE.search && !searchShownInBar(view)
  ? `<button type="button" class="tc-zoom" data-action="search-open" data-view="${view}" aria-label="Search the passives">${icon(14, LOUPE)}</button>`
  : "");
const searchInCounts = view => (searchShownInBar(view) ? searchField(view) : "");
const searchOverTree = view => (loupe() ? "" : searchField(view));
ACTIONS["search-open"] = element => {
  const view = element.dataset.view;
  STATE.searchOpen[view] = true;
  renderSheet();
  // After the click, which would otherwise leave the focus on the page, the button it was on gone.
  setTimeout(() => document.querySelector(`input[data-search="${view}"]`)?.focus());
  return false;
};
// The field of the loupe closes when emptied, the bar given back to the counts.
function closeLoupe(view) {
  if (!loupe() || wordsOf(STATE.search[view]).length > 0) return;
  STATE.searchOpen[view] = false;
  renderSheet();
}

// Typing searches at once, without drawing the page again, so that the field keeps the focus: its count
// and its cross change in place, and its tree is drawn again.
function searchFor(input, text) {
  const view = input.dataset.search;
  STATE.search[view] = text;
  input.value = text;
  const field = input.closest(".ts-field"), count = field.querySelector(".ts-count");
  const typed = wordsOf(text).length > 0;
  field.classList.toggle("is-typed", typed);
  count.textContent = typed ? countWords(foundCount(text)) : "";
  count.classList.toggle("is-none", typed && foundCount(text) === 0);
  askDrawing(input.closest(".app-tree").querySelector('canvas[data-tree="main"]'));
}
document.getElementById("sheet").addEventListener("input", event => {
  if (event.target.dataset.search) searchFor(event.target, event.target.value);
});
// Esc empties the field, and leaves the focus in it.
// Esc empties the field and leaves the focus in it; on a field already empty, the loupe closes it.
document.getElementById("sheet").addEventListener("keydown", event => {
  if (event.key !== "Escape" || !event.target.dataset.search) return;
  event.preventDefault();
  if (event.target.value === "") closeLoupe(event.target.dataset.search);
  else searchFor(event.target, "");
});
ACTIONS["search-clear"] = element => {
  const input = element.closest(".ts-field").querySelector("input");
  searchFor(input, "");
  if (loupe()) closeLoupe(input.dataset.search);
  else input.focus();
  return false;
};
// The veil, tuned on its slider, draws the trees of the search again at each step.
document.getElementById("tabs").addEventListener("input", event => {
  if (event.target.dataset.variant !== "searchVeil") return;
  for (const canvas of mainTrees()) if (canvas.dataset.view in STATE.search) askDrawing(canvas);
});
