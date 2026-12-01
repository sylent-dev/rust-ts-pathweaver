// The questions of the FAQ folded, on the paper, in rows (4bis3; the owner, 2026-12-01: folded, on the paper, then
// N1 Rows of twelve folds, three at each of four temperatures; the eleven others whole at commit 5b61fbe, in the pull
// request of 4bis3). A details a question: its text, its sign, its answer. The one of the anchor in the address open (the first, here). No link drawn beside a question
// (the owner, 2026-12-01: not the « # » in front of it, nor a link icon, nor « Copy the link »): opening a question
// writes /faq#its-anchor in the address, the link to paste in #pw-help (not in the mock-up, whose address holds its
// sections).
//
// How a question opens and closes, on the control « FAQ · motion » (the owner, 2026-12-01: several animations to
// compare): at once; its answer sliding down; sliding and fading in; its paragraphs coming one after the other; with a
// bounce; with a light that sweeps its row. The sign turns « + » into « − » as it opens, in every motion but « None ».
// Without motion when the system asks for less.

// A paragraph is a text; a block of its own (the folders of the game) a function that draws it.
const faqAnswer = answer => answer.map(part => (typeof part === "function" ? part() : `<p>${part}</p>`)).join("");

const faqQuestion = ([id, question, answer], index) => `<details class="faq-q" id="${id}" ${index === 0 ? "open" : ""}>
    <summary><h2>${question}</h2><span class="faq-sign" aria-hidden="true"></span></summary>
    <div class="faq-body"><div class="faq-said">${faqAnswer(answer)}</div></div>
  </details>`;
const faqQuestions = questions => `<div class="faq">${questions.map(faqQuestion).join("")}</div>`;

// The motions: the slide of the answer (its height, from nothing to its own, or back), its duration and its curve to
// open and to close, and what moves with it.
const FAQ_MOTIONS = {
  slide: { open: [240, "var(--ease-out-soft)"], close: [180, "ease-in"] },
  fade: { open: [260, "var(--ease-out-soft)"], close: [180, "ease-in"], said: true },
  cascade: { open: [260, "var(--ease-out-soft)"], close: [180, "ease-in"], cascade: true },
  spring: { open: [440, "var(--ease-overshoot)"], close: [200, "ease-in"] },
  sweep: { open: [260, "var(--ease-out-soft)"], close: [180, "ease-in"], sweep: true },
};
// The curves of the tokens, which the Web Animations take as they are, not as custom properties.
const easing = value => (value.startsWith("var(")
  ? getComputedStyle(document.documentElement).getPropertyValue(value.slice(4, -1)).trim() : value);

// A click on a question opens it, and nothing else: the other windows of the mock-up close on any click by drawing the
// page again (STATE.changesOpen, STATE.nextOpen…), which would draw the question closed again. The question still opens:
// stopping the click doesn't stop what it does. With a motion, the question opens or closes here, animated.
document.addEventListener("click", event => {
  const summary = event.target.closest(".faq-q summary");
  if (!summary) return;
  event.stopPropagation();
  const motion = FAQ_MOTIONS[chosen.faqMotion];
  if (!motion || lessMotion()) return;
  event.preventDefault();
  const item = summary.parentElement;
  if (item.open && !item.classList.contains("is-closing")) closeAnimated(item, motion);
  else openAnimated(item, motion);
}, true);

// « Copy » beside a folder of the game: the folder copied, « Copied » for 1.5 second, as in the box of Download .build;
// in place, not by drawing the page again (ACTIONS), which would close the questions open, and stopped as the click goes
// down, so that the other windows don't draw it again either.
document.addEventListener("click", event => {
  const button = event.target.closest(".faq-path-copy");
  if (!button) return;
  event.stopPropagation();
  navigator.clipboard?.writeText(button.dataset.path).catch(() => {});
  button.textContent = "Copied";
  clearTimeout(button.copiedTimer);
  button.copiedTimer = setTimeout(() => { button.textContent = "Copy"; }, 1500);
}, true);

function slide(body, from, to, [duration, curve]) {
  body.getAnimations().forEach(animation => animation.cancel());
  return body.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration, easing: easing(curve) });
}

function openAnimated(item, motion) {
  const body = item.querySelector(".faq-body");
  const from = item.classList.contains("is-closing") ? body.getBoundingClientRect().height : 0;
  item.classList.remove("is-closing");
  item.open = true;
  const to = body.getBoundingClientRect().height;
  body.classList.add("is-moving");
  slide(body, from, to, motion.open).onfinish = () => body.classList.remove("is-moving");
  const [duration] = motion.open;
  const said = item.querySelector(".faq-said");
  if (motion.said) {
    said.animate([{ opacity: 0, translate: "0 -6px" }, { opacity: 1, translate: "0 0" }], { duration, easing: "ease-out" });
  }
  if (motion.cascade) {
    [...said.children].forEach((part, index) => part.animate([{ opacity: 0, translate: "0 8px" }, { opacity: 1, translate: "0 0" }],
      { duration: 280, delay: 60 + index * 70, easing: "ease-out", fill: "backwards" }));
  }
  if (motion.sweep) {
    const light = document.createElement("span");
    light.className = "faq-sweep";
    item.querySelector("summary").append(light);
    light.animate([{ backgroundPosition: "100% 0" }, { backgroundPosition: "0% 0" }], { duration: 650, easing: "ease-out" })
      .onfinish = () => light.remove();
  }
}

function closeAnimated(item, motion) {
  const body = item.querySelector(".faq-body");
  item.classList.add("is-closing");
  body.classList.add("is-moving");
  if (motion.said || motion.cascade) item.querySelector(".faq-said").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: "forwards" });
  slide(body, body.getBoundingClientRect().height, 0, motion.close).onfinish = () => {
    item.classList.remove("is-closing");
    body.classList.remove("is-moving");
    item.open = false;
    item.querySelector(".faq-said").getAnimations().forEach(animation => animation.cancel());
  };
}
