// The questions of the FAQ folded, on the paper (4bis3; the owner, 2026-12-01: folded, on the paper; « 3 variantes à
// température normale, 3 à température élevée, 3 à température explosive et 3 où tu explores, pour le fun »), on the
// control « FAQ · fold ». The one of the anchor in the address open (the first, here). No link drawn beside a question
// (the owner, 2026-12-01: not the « # » in front of it, nor a link icon, nor « Copy the link »): opening a question
// writes /faq#its-anchor in the address, the link to paste in #pw-help (not in the mock-up, whose address holds its
// sections). One markup for all but X1 (a details a question: its number, its text, its sign, its answer); each variant
// draws it in its own style sheet (css/faq-folds-*.css).
//
// - Normal: N1 Rows, a shade a question, « + » at the right; N2 Bare, on the paper, a chevron that turns; N3 Numbered,
//   the numbers in the font of the name, the open one on a shade.
// - High: H1 Lattice, the rows snapped to the lines of the paper, a cell of 48 pixels for the sign; H2 Blades, the
//   blades of the foot, the open one in the blue; H3 Headlines, the questions large in the font of the name, the
//   number of the open one in a watermark.
// - Explosive: X1 Two panes, the questions on the left, the answer chosen on the right; X2 Lit paper, the lines of
//   the paper lit under an open answer, as under a file dropped on the first visit; X3 Search, a field that filters
//   the questions as one types, the words found marked.
// - For fun: F1 Notes, notes pinned on the paper, the open one straightened over the width; F2 Passives, the
//   questions as passives on a path, an open one allocated, the path lit up to it, the points counted; F3 Dialogue,
//   the questions as messages, Pathweaver typing its answer.

const LATTICE = 48;   // the tile of the paper of the pages of the site (--home-grid, css/home-drop.css)

// A paragraph is a text; a block of its own (the folders of the game) a function that draws it.
const faqAnswer = answer => answer.map(part => (typeof part === "function" ? part() : `<p>${part}</p>`)).join("");
const faqNumber = index => String(index + 1).padStart(2, "0");

const faqItem = fold => ([id, question, answer], index) => `<details class="faq-q" id="${id}" ${index === 0 ? "open" : ""}>
    <summary><span class="faq-num" aria-hidden="true">${faqNumber(index)}</span>
      <h2><span class="faq-text" data-plain="${escapeHtml(question)}">${question}</span></h2>
      <span class="faq-sign" aria-hidden="true"></span></summary>
    <div class="faq-body">${fold === "f3" ? `<span class="faq-avatar" aria-hidden="true">${logoMark(18)}</span>
      <span class="faq-dots" aria-hidden="true"><i></i><i></i><i></i></span>` : ""}<div class="faq-said">${faqAnswer(answer)}</div></div>
  </details>`;

// X1: the list of the questions, each a button; the answer of the one chosen beside it.
STATE.faqPick = 0;
ACTIONS.faqPick = element => {
  STATE.faqPick = Number(element.dataset.index);
  return true;
};
const faqPanes = questions => {
  const pick = Math.min(STATE.faqPick, questions.length - 1);
  const [id, question, answer] = questions[pick];
  return `<div class="faq is-x1">
    <ol class="faq-index">${questions.map(([, text], index) => `<li><button type="button" class="faq-pick ${index === pick ? "is-on" : ""}"
      data-action="faqPick" data-index="${index}" aria-pressed="${index === pick}"><span class="faq-num">${faqNumber(index)}</span>${text}</button></li>`).join("")}</ol>
    <section class="faq-pane" id="${id}"><h2>${question}</h2>${faqAnswer(answer)}</section>
  </div>`;
};

const SEARCH_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>`;
const faqCount = (shown, all) => (shown === all ? `${all} questions` : `${shown} of ${all} questions`);

function faqFolds(questions) {
  const fold = chosen.faqFold;
  if (fold === "x1") return faqPanes(questions);
  const rows = fold === "n1" || fold === "x3" ? "is-rows" : "";
  const list = `<div class="faq is-${fold} ${rows}">${questions.map(faqItem(fold)).join("")}</div>`;
  if (fold === "x3") {
    return `<label class="faq-search">${SEARCH_ICON}<input type="search" placeholder="Search the questions" aria-label="Search the questions" data-faq-search></label>
      <p class="faq-count" aria-live="polite">${faqCount(questions.length, questions.length)}</p>${list}
      <p class="faq-none" hidden>No question matches. Ask yours on <a href="${DISCORD_URL}" target="_blank" rel="noopener">Discord, in #pw-help</a>.</p>`;
  }
  if (fold === "f2") return `<p class="faq-points"><b>1</b> / ${questions.length} points allocated</p>${list}`;
  return list;
}

// X3: the questions that hold every word typed, the others hidden; the words marked in the questions, and the answers
// that hold one opened. An empty field shows them all again, as they were.
const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function filterFaq(input) {
  const article = input.closest(".text-article");
  const words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const found = words.length ? new RegExp(`(${words.map(escapeRegExp).join("|")})`, "gi") : null;
  const items = [...article.querySelectorAll(".faq-q")];
  let shown = 0;
  for (const item of items) {
    const match = words.every(word => item.textContent.toLowerCase().includes(word));
    item.hidden = !match;
    if (match) shown += 1;
    const text = item.querySelector(".faq-text");
    text.innerHTML = found ? escapeHtml(text.dataset.plain).replace(found, "<mark>$1</mark>") : escapeHtml(text.dataset.plain);
    if (found && match) item.open = found.test(item.querySelector(".faq-said").textContent);
    if (found) found.lastIndex = 0;
  }
  article.querySelector(".faq-count").textContent = faqCount(shown, items.length);
  article.querySelector(".faq-none").hidden = shown > 0;
}
document.getElementById("sheet").addEventListener("input", event => {
  if (event.target.matches("[data-faq-search]")) filterFaq(event.target);
});

// H1 and X2: the rows on the lines of the paper. H1 starts its list and its rows on a line, and rounds each summary
// and each answer up to whole cells; X2 gives the light of each question the phase of the paper under it.
function onLattice() {
  for (const faq of document.querySelectorAll(".faq.is-h1")) {
    const paper = faq.closest(".site-paper").getBoundingClientRect();
    faq.style.cssText = "";
    for (const part of faq.querySelectorAll("summary, .faq-body")) part.style.minHeight = "";
    const box = faq.getBoundingClientRect();
    const left = Math.floor((box.left - paper.left) / LATTICE) * LATTICE;
    const right = Math.ceil((box.right - paper.left) / LATTICE) * LATTICE;
    const down = modulo(LATTICE - modulo(box.top - paper.top, LATTICE), LATTICE);
    faq.style.cssText = `margin-top:${down + LATTICE}px;margin-left:${left - (box.left - paper.left)}px;width:${right - left}px`;
    for (const part of faq.querySelectorAll("summary, details[open] > .faq-body")) {
      part.style.minHeight = `${Math.ceil(part.getBoundingClientRect().height / LATTICE) * LATTICE}px`;
    }
  }
  for (const item of document.querySelectorAll(".faq.is-x2 .faq-q")) {
    const paper = item.closest(".site-paper").getBoundingClientRect();
    const box = item.getBoundingClientRect();
    // The light reaches 32 pixels over and under the question, 56 on its sides (css/faq-folds-explosive.css).
    item.style.setProperty("--gx", `${modulo(box.left - 56 - paper.left, LATTICE)}px`);
    item.style.setProperty("--gy", `${modulo(box.top - 32 - paper.top, LATTICE)}px`);
  }
}
AFTER_RENDER.push(onLattice);
AFTER_RENDER.push(() => document.fonts.ready.then(onLattice));
// The sliders of the column and of the size move the rows without drawing the page again.
document.getElementById("tabs").addEventListener("input", onLattice);

// A click on a question opens it, and nothing else: the other windows of the mock-up close on any click by drawing the
// page again (STATE.changesOpen, STATE.nextOpen…), which would draw the question closed again. The question still opens:
// stopping the click doesn't stop what it does.
document.addEventListener("click", event => {
  if (event.target.closest(".faq-q summary")) event.stopPropagation();
}, true);

// A question opened or closed: F3 types its answer a moment; F2 counts its points; H1 and X2 measure again.
document.addEventListener("toggle", event => {
  const item = event.target;
  if (!(item instanceof HTMLElement) || !item.matches(".faq-q")) return;
  const faq = item.closest(".faq");
  if (faq.classList.contains("is-f3") && item.open && !lessMotion()) {
    item.classList.add("is-typing");
    setTimeout(() => item.classList.remove("is-typing"), 900);
  }
  if (faq.classList.contains("is-f2")) {
    faq.closest(".text-article").querySelector(".faq-points b").textContent = faq.querySelectorAll(".faq-q[open]").length;
  }
  onLattice();
}, true);
