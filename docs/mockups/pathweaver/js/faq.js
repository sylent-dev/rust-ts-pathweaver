// The questions of the FAQ folded, on the paper, in rows (4bis3; the owner, 2026-12-01: folded, on the paper, then
// N1 Rows of twelve folds, three at each of four temperatures; the eleven others whole at commit 5b61fbe, in the pull
// request of 4bis3). A details a question: its text, its sign, its answer. The one of the anchor in the address open
// (the first, here). No link drawn beside a question (the owner, 2026-12-01: not the « # » in front of it, nor a link
// icon, nor « Copy the link »): opening a question writes /faq#its-anchor in the address, the link to paste in #pw-help
// (not in the mock-up, whose address holds its sections).
//
// A question opens with its answer sliding down and fading in, and closes with it fading out and sliding up (the owner,
// 2026-12-01: « Slide & fade », of six motions; the five others, at once, a slide alone, the paragraphs one after the
// other, a bounce and a light that sweeps the row, whole at commit d19bf16, in the pull request of 4bis3). Its sign
// turns « + » into « − » as it opens, and back as soon as it starts closing. At once when the system asks for less
// motion.

// A paragraph is a text; a block of its own (the folders of the game) a function that draws it.
const faqAnswer = answer => answer.map(part => (typeof part === "function" ? part() : `<p>${part}</p>`)).join("");

const faqQuestion = ([id, question, answer], index) => `<details class="faq-q" id="${id}" ${index === 0 ? "open" : ""}>
    <summary><h2>${question}</h2><span class="faq-sign" aria-hidden="true"></span></summary>
    <div class="faq-body"><div class="faq-said">${faqAnswer(answer)}</div></div>
  </details>`;
const faqQuestions = questions => `<div class="faq">${questions.map(faqQuestion).join("")}</div>`;

// The motion: the height of the answer, from nothing to its own or back, its duration and its curve to open and to
// close; its text fading in as it comes down 6 pixels, and fading out at once as it closes.
const FAQ_OPEN = { duration: 260, curve: "--ease-out-soft" };
const FAQ_CLOSE = { duration: 180, curve: "ease-in" };
const FAQ_FADE_OUT = 120;
// A curve of the tokens, which the Web Animations take as it is, not as a custom property.
const easing = curve => (curve.startsWith("--") ? getComputedStyle(document.documentElement).getPropertyValue(curve).trim() : curve);

// A click on a question opens or closes it here, animated, and does nothing else: the other windows of the mock-up
// close on any click by drawing the page again (STATE.changesOpen, STATE.nextOpen…), which would draw the question
// closed again.
document.addEventListener("click", event => {
  const summary = event.target.closest(".faq-q summary");
  if (!summary) return;
  event.stopPropagation();
  if (lessMotion()) return;
  event.preventDefault();
  const item = summary.parentElement;
  if (item.open && !item.classList.contains("is-closing")) closeAnimated(item);
  else openAnimated(item);
}, true);

// The icon that copies a folder of the game (the owner, 2026-12-01, after the email of the foot of sylent.art,
// src/scripts/site.ts): a word rises from it and fades, « Copied » in the blue, or « Copy failed » in the red when the
// browser refuses the clipboard (rare: the folder is then selected by hand); no check, which said it a second time.
// A new click replaces the word still shown; a screen reader hears it, the folder named. In place, not by drawing the
// page again (ACTIONS), which would close the questions open, and stopped as the click goes down, so that the other
// windows don't draw it again either.
document.addEventListener("click", async event => {
  const button = event.target.closest(".faq-path-copy");
  if (!button) return;
  event.stopPropagation();
  const copied = await navigator.clipboard?.writeText(button.dataset.path).then(() => true, () => false) ?? false;
  button.querySelector(".faq-copied")?.remove();
  const word = Object.assign(document.createElement("span"), {
    className: `faq-copied ${copied ? "" : "is-failed"}`,
    textContent: copied ? "Copied" : "Copy failed",
  });
  word.setAttribute("aria-hidden", "true");
  word.addEventListener("animationend", () => word.remove());
  button.append(word);
  const announce = button.closest(".faq-folders").querySelector(".faq-announce");
  announce.textContent = "";
  announce.textContent = copied ? "Folder copied" : "Copy failed";
}, true);

function slide(body, from, to, { duration, curve }) {
  body.getAnimations().forEach(animation => animation.cancel());
  return body.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration, easing: easing(curve) });
}

function openAnimated(item) {
  const body = item.querySelector(".faq-body");
  const said = item.querySelector(".faq-said");
  const from = item.classList.contains("is-closing") ? body.getBoundingClientRect().height : 0;
  item.classList.remove("is-closing");
  said.getAnimations().forEach(animation => animation.cancel());
  item.open = true;
  const to = body.getBoundingClientRect().height;
  body.classList.add("is-moving");
  slide(body, from, to, FAQ_OPEN).onfinish = () => body.classList.remove("is-moving");
  said.animate([{ opacity: 0, translate: "0 -6px" }, { opacity: 1, translate: "0 0" }], { duration: FAQ_OPEN.duration, easing: "ease-out" });
}

function closeAnimated(item) {
  const body = item.querySelector(".faq-body");
  const said = item.querySelector(".faq-said");
  item.classList.add("is-closing");
  body.classList.add("is-moving");
  said.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FAQ_FADE_OUT, fill: "forwards" });
  slide(body, body.getBoundingClientRect().height, 0, FAQ_CLOSE).onfinish = () => {
    item.classList.remove("is-closing");
    body.classList.remove("is-moving");
    item.open = false;
    said.getAnimations().forEach(animation => animation.cancel());
  };
}
