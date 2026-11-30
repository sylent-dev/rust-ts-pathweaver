// The page of the mock-up: its styles, its open decisions and their controls, its sections.
//
// - The style, Frost Night, is tokens only (css/tokens.css); the components use nothing else.
// - VARIANTS holds one group of tabs per open decision; the address keeps the choices
//   (e.g. ?homeWidth=900), to share them. A group is removed once decided.
//   A value that combines with others is a list (`select: true` and the CSS `variable` it sets);
//   a value tuned by eye is a slider (`range`, its `variable` and its `unit`).
//   A group with a `panel` goes into a panel of that name, open from the bar, under the heading of its `part`;
//   a group with `presets` sets the other groups at once when one of its tabs is clicked. A panel starts with a
//   button that resets it: to its temperature, or else to the fallbacks.
// - SECTIONS lists every scenario and state, each a function that returns
//   [title, [[label, html], …]]: a section script adds its own with addSection(), and the newest
//   section comes first. Past ten sections, a table of contents under the header links to each.

// The style of the mock-up: 28 · Frost Night, kept by the owner of 29 proposals (2026-11-17), the
// only one of version 1 (the owner, 2026-11-21). Frost and Ember, set aside until after version 1, are
// whole at commit 8a58558 (docs/backlog.md, Styles).
const STYLE = { title: "28 · Frost Night", text: "Dark: a blue black, pale blue lines, flat boxes, one blue (Manrope)." };

// The temperatures of the foot (4bis2), from the calmest to the wildest: each sets every control of the panel
// « Foot ». 7 is the closest to the foot of Exile Market; the fallback of each control is its value in 7.
const FOOT_TONES = {
  7: { footSpacing: "100", footBleed: "96", footFade: "96", footShade: "45", footEdge: "27", footBrand: "28", footGrid: "12", footGridSize: "48", footGridOpacity: "4",
    footGridFade: "100", footFluidOpacity: "70", footMarkInk: "21", footMarkLayer: "under", markOpacity: "100", markColour: "11",
    markGlow: "0", markSize: "300", markX: "66", markDrop: "38", markTurn: "0", markSpin: "0",
    footBlade: "17", bladeFill: "40", bladeOutline: "45", bladeCut: "10", bladeOffset: "5" },
  8: { footSpacing: "100", footBleed: "120", footFade: "120", footShade: "35", footEdge: "26", footBrand: "29", footGrid: "13", footGridSize: "60", footGridOpacity: "6",
    footGridFade: "100", footFluidOpacity: "85", footMarkInk: "22", footMarkLayer: "under", markOpacity: "100", markColour: "18",
    markGlow: "0", markSize: "360", markX: "72", markDrop: "30", markTurn: "0", markSpin: "0",
    footBlade: "17", bladeFill: "60", bladeOutline: "70", bladeCut: "12", bladeOffset: "6" },
  9: { footSpacing: "100", footBleed: "72", footFade: "64", footShade: "65", footEdge: "26", footBrand: "29", footGrid: "15", footGridSize: "40", footGridOpacity: "14",
    footGridFade: "80", footFluidOpacity: "100", footMarkInk: "24", footMarkLayer: "over", markOpacity: "100", markColour: "45",
    markGlow: "14", markSize: "460", markX: "80", markDrop: "42", markTurn: "0", markSpin: "0",
    footBlade: "19", bladeFill: "85", bladeOutline: "95", bladeCut: "14", bladeOffset: "6" },
  10: { footSpacing: "100", footBleed: "160", footFade: "160", footShade: "85", footEdge: "26", footBrand: "29", footGrid: "14", footGridSize: "32", footGridOpacity: "30",
    footGridFade: "60", footFluidOpacity: "100", footMarkInk: "23", footMarkLayer: "over", markOpacity: "100", markColour: "50",
    markGlow: "26", markSize: "640", markX: "50", markDrop: "18", markTurn: "180", markSpin: "120",
    footBlade: "19", bladeFill: "100", bladeOutline: "100", bladeCut: "20", bladeOffset: "9" },
};

const VARIANTS = {
  // The width of the windows of the home page (2l): the minimum of specs.md, half a 1920-pixel screen, and a wide
  // window of the owner's screen.
  homeWidth: { label: "Home width", options: { 900: "900 px", 960: "960 px", 1600: "1,600 px" }, fallback: "960" },
  // The thin foot under the page of a build (4bis2, the owner, 2026-11-30: the whole foot only on the home page and the
  // pages of text): what it holds on the right of the notice.
  thinFoot: { label: "Thin foot (a build)", options: { 30: "30 · Legal and signature", 31: "31 · With the mark", 32: "32 · Signature alone" }, fallback: "30" },
  // The foot of the site (4bis2), after the foot of Exile Market (the owner, 2026-11-30: « la même direction
  // artistique », a darker shade, the mark in a watermark cut by the edge, the notice on one line, the fluid kept):
  // its controls in the panel « Foot ». A temperature sets them all at once (FOOT_TONES), then each one moves alone.
  // Numbered once across the series of step 4 bis, after 1 to 4 (the headings, set aside for the blades of Exile
  // Market: whole at commit 08ec919) and 5 and 6 (the top of the pages of text).
  footTone: { label: "Temperature", panel: "Foot", options: { 7: "7 · Calm", 8: "8 · Warm", 9: "9 · Hot", 10: "10 · Wild" }, fallback: "7", presets: FOOT_TONES },
  footShade: { label: "Shade (black in the page)", panel: "Foot", part: "The foot", range: { min: 0, max: 95, step: 1 }, variable: "--foot-shade", unit: "%", fallback: FOOT_TONES[7].footShade },
  footSpacing: { label: "Spacing (100: the values written)", panel: "Foot", range: { min: 40, max: 160, step: 5 }, variable: "--foot-spacing", unit: "", fallback: FOOT_TONES[7].footSpacing },
  footFade: { label: "Fade from the page to the shade", panel: "Foot", range: { min: 0, max: 240, step: 8 }, variable: "--foot-fade", unit: "px", fallback: FOOT_TONES[7].footFade },
  footBleed: { label: "Paper of the page over the foot (first visit)", panel: "Foot", range: { min: 0, max: 240, step: 8 }, variable: "--foot-bleed", unit: "px", fallback: FOOT_TONES[7].footBleed },
  footEdge: { label: "Top edge", panel: "Foot", options: { 25: "25 · Line", 26: "26 · Glow", 27: "27 · None" }, fallback: FOOT_TONES[7].footEdge },
  footBrand: { label: "Brand", panel: "Foot", options: { 28: "28 · Mark and name", 29: "29 · Name only" }, fallback: FOOT_TONES[7].footBrand },
  footGrid: { label: "Grid", panel: "Foot", part: "The grid", options: { 11: "11 · Graph paper", 12: "12 · Large squares", 13: "13 · Major lines", 14: "14 · Dots", 15: "15 · Crosses", 16: "16 · Triangles" }, fallback: FOOT_TONES[7].footGrid },
  footGridSize: { label: "Grid size", panel: "Foot", range: { min: 16, max: 96, step: 4 }, variable: "--foot-grid-size", unit: "px", fallback: FOOT_TONES[7].footGridSize },
  footGridOpacity: { label: "Grid opacity", panel: "Foot", range: { min: 0, max: 40, step: 0.5 }, variable: "--foot-grid-opacity", unit: "%", fallback: FOOT_TONES[7].footGridOpacity },
  footGridFade: { label: "Grid fade from the top", panel: "Foot", range: { min: 0, max: 100, step: 5 }, variable: "--foot-grid-fade", unit: "%", fallback: FOOT_TONES[7].footGridFade },
  footFluidOpacity: { label: "Fluid opacity", panel: "Foot", range: { min: 0, max: 100, step: 5 }, variable: "--foot-fluid-opacity", unit: "%", fallback: FOOT_TONES[7].footFluidOpacity },
  footMarkInk: { label: "Watermark ink", panel: "Foot", part: "The watermark", options: { 21: "21 · Solid", 22: "22 · Two inks", 23: "23 · Outline", 24: "24 · Engraved" }, fallback: FOOT_TONES[7].footMarkInk },
  footMarkLayer: { label: "Watermark layer", panel: "Foot", options: { under: "Under the grid", over: "Over the grid" }, fallback: FOOT_TONES[7].footMarkLayer },
  markOpacity: { label: "Watermark opacity", panel: "Foot", range: { min: 0, max: 100, step: 1 }, variable: "--mark-opacity", unit: "%", fallback: FOOT_TONES[7].markOpacity },
  markColour: { label: "Watermark colour (blue in the shade)", panel: "Foot", range: { min: 0, max: 100, step: 1 }, variable: "--mark-colour", unit: "%", fallback: FOOT_TONES[7].markColour },
  markGlow: { label: "Watermark glow", panel: "Foot", range: { min: 0, max: 40, step: 1 }, variable: "--mark-glow", unit: "px", fallback: FOOT_TONES[7].markGlow },
  markSize: { label: "Watermark size", panel: "Foot", range: { min: 80, max: 800, step: 10 }, variable: "--mark-size", unit: "px", fallback: FOOT_TONES[7].markSize },
  markX: { label: "Watermark across", panel: "Foot", range: { min: 0, max: 100, step: 1 }, variable: "--mark-x", unit: "%", fallback: FOOT_TONES[7].markX },
  markDrop: { label: "Watermark cut by the bottom", panel: "Foot", range: { min: 0, max: 90, step: 1 }, variable: "--mark-drop", unit: "%", fallback: FOOT_TONES[7].markDrop },
  markTurn: { label: "Watermark angle", panel: "Foot", range: { min: -180, max: 180, step: 5 }, variable: "--mark-turn", unit: "deg", fallback: FOOT_TONES[7].markTurn },
  markSpin: { label: "Watermark spin (a turn, 0: still)", panel: "Foot", range: { min: 0, max: 240, step: 10 }, variable: "--mark-spin", unit: "s", fallback: FOOT_TONES[7].markSpin },
  footBlade: { label: "Blade shape", panel: "Foot", part: "The blades of the headings", options: { 17: "17 · Exile Market", 18: "18 · Plain", 19: "19 · Slanted", 20: "20 · Ghost" }, fallback: FOOT_TONES[7].footBlade },
  bladeFill: { label: "Blade colour (blue in the shade)", panel: "Foot", range: { min: 0, max: 100, step: 1 }, variable: "--blade-fill", unit: "%", fallback: FOOT_TONES[7].bladeFill },
  bladeOutline: { label: "Blade outline opacity", panel: "Foot", range: { min: 0, max: 100, step: 1 }, variable: "--blade-outline", unit: "%", fallback: FOOT_TONES[7].bladeOutline },
  bladeCut: { label: "Blade cut", panel: "Foot", range: { min: 0, max: 24, step: 1 }, variable: "--blade-cut", unit: "px", fallback: FOOT_TONES[7].bladeCut },
  bladeOffset: { label: "Blade outline offset", panel: "Foot", range: { min: 0, max: 12, step: 1 }, variable: "--blade-offset", unit: "px", fallback: FOOT_TONES[7].bladeOffset },
};

const SECTIONS = [];
// The newest section goes at the top of the page: the scripts of the sections load oldest first.
const addSection = section => SECTIONS.unshift(section);

// What the windows show and the user changes in them (the level, the weapon set…): the blocks
// read it, the actions change it, and the page draws again.
const STATE = {};
const ACTIONS = {};
// Called after each drawing, to draw what HTML can't (the canvas of the tree).
const AFTER_RENDER = [];
// The page draws a component many times (the level band, the band of the open builds): each drawing
// takes the next number of its kind, the same from one drawing of the page to the next, so that a
// menu or a window opens in the one clicked and not in all of them.
const INSTANCES = {};
const nextInstance = kind => (INSTANCES[kind] = (INSTANCES[kind] ?? -1) + 1);

// The motions stop when the system asks for less motion.
const lessMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const params = new URLSearchParams(location.search);
const accepts = (variant, value) => variant.range
  ? value !== null && Number(value) >= variant.range.min && Number(value) <= variant.range.max
  : value in variant.options;
const chosen = Object.fromEntries(Object.entries(VARIANTS).map(([key, variant]) =>
  [key, accepts(variant, params.get(key)) ? params.get(key) : variant.fallback]));

// Escapes a text of the data before it goes into HTML: the data come from files of strangers.
const escapeHtml = text => String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// The name of a build, which the core gives as none when it shows nothing (4g4a: spaces, marks of direction,
// characters drawn as nothing), empty in the data of the mock-up: « Untitled build » in the weak grey, in the
// header, the band and the colophon (4g4b); in a tooltip, the same words without the grey.
const UNTITLED = "Untitled build";
const buildName = name => (name ? escapeHtml(name) : `<span class="app-weak">${UNTITLED}</span>`);
const buildTitle = name => escapeHtml(name || UNTITLED);

function applyVariables() {
  for (const [key, variant] of Object.entries(VARIANTS)) {
    if (variant.variable) document.documentElement.style.setProperty(variant.variable, chosen[key] + (variant.unit ?? ""));
  }
}
const keepInAddress = () => history.replaceState(null, "", "?" + new URLSearchParams(chosen) + location.hash);

const controlOf = ([key, variant]) => variant.range
  ? `<label class="group"><span>${variant.label}</span><input type="range" data-variant="${key}" min="${variant.range.min}" max="${variant.range.max}" step="${variant.range.step}" value="${chosen[key]}"><output>${chosen[key]}${variant.unit ?? ""}</output></label>`
  : variant.select
  ? `<label class="group"><span>${variant.label}</span><select data-variant="${key}">${Object.entries(variant.options).map(([value, label]) =>
    `<option value="${value}" ${chosen[key] === value ? "selected" : ""}>${label}</option>`).join("")}</select></label>`
  : `<div class="group"><span>${variant.label}</span>${Object.entries(variant.options).map(([value, label]) =>
    `<button type="button" data-variant="${key}" data-value="${value}" aria-pressed="${chosen[key] === value}">${label}</button>`).join("")}</div>`;

// The panels open stay open when the controls are drawn again; they start open, to be found at once.
const OPEN_PANELS = new Set(Object.values(VARIANTS).map(variant => variant.panel).filter(Boolean));

// The reset of a panel: back to the values of its temperature (a group with `presets`), or else to the fallbacks.
const presetsOf = panel => Object.entries(VARIANTS).find(([, variant]) => variant.panel === panel && variant.presets);
const resetOf = panel => {
  const [key, variant] = presetsOf(panel) ?? [];
  return `<button type="button" class="page-reset" data-reset="${panel}">Reset${variant ? ` to ${variant.options[chosen[key]]}` : ""}</button>`;
};
function resetPanel(panel) {
  const [key, variant] = presetsOf(panel) ?? [];
  if (variant) Object.assign(chosen, variant.presets[chosen[key]]);
  else for (const [name, entry] of Object.entries(VARIANTS)) if (entry.panel === panel) chosen[name] = entry.fallback;
}

function renderControls() {
  const entries = Object.entries(VARIANTS);
  const panels = [...new Set(entries.map(([, variant]) => variant.panel).filter(Boolean))];
  document.getElementById("tabs").innerHTML = entries.filter(([, variant]) => !variant.panel).map(controlOf).join("")
    + panels.map(panel => `<details class="page-panel" data-panel="${panel}" ${OPEN_PANELS.has(panel) ? "open" : ""}>
      <summary>${panel}</summary><div class="page-panel-body">${resetOf(panel)}${entries.filter(([, variant]) => variant.panel === panel).map(entry =>
        (entry[1].part ? `<h3>${entry[1].part}</h3>` : "") + controlOf(entry)).join("")}</div></details>`).join("");
}

function renderSheet() {
  for (const kind of Object.keys(INSTANCES)) delete INSTANCES[kind];
  const sections = SECTIONS.map(section => section());
  const contents = sections.length > 10
    ? `<nav class="page-contents" aria-label="Sections">${sections.map(([title], index) =>
      `<a href="#section-${index + 1}">${title.split(":")[0]}</a>`).join("")}</nav>`
    : "";
  document.getElementById("sheet").innerHTML = `
    <header class="page-header"><h1>Pathweaver · ${STYLE.title}</h1><p>${STYLE.text} Sample data computed from a build of the corpus and the passive tree of Path of Exile 2 ${BUILDS.treeVersion}.</p>${contents}</header>
    ${sections.map(([title, slots], index) => `<section class="page-section" id="section-${index + 1}"><h2>${title}</h2><div class="page-row">${
      slots.map(([label, html]) => `<div class="page-slot"><span>${label}</span>${html}</div>`).join("")}</div></section>`).join("")}`;
  for (const after of AFTER_RENDER) after();
}

function render() {
  for (const key of Object.keys(VARIANTS)) document.documentElement.dataset[key] = chosen[key];
  applyVariables();
  renderControls();
  renderSheet();
}

document.getElementById("tabs").addEventListener("click", event => {
  const { variant, value, reset } = event.target.dataset;
  if (reset) {
    resetPanel(reset);
    keepInAddress();
    render();
    return;
  }
  if (!variant || value === undefined) return;
  chosen[variant] = value;
  if (VARIANTS[variant].presets) Object.assign(chosen, VARIANTS[variant].presets[value]);
  keepInAddress();
  render();
});
document.getElementById("tabs").addEventListener("toggle", event => {
  const { panel } = event.target.dataset ?? {};
  if (panel) event.target.open ? OPEN_PANELS.add(panel) : OPEN_PANELS.delete(panel);
}, true);   // "toggle" doesn't bubble
// A list fires "input" too; so does a slider, at every step of its move.
document.getElementById("tabs").addEventListener("input", event => {
  const { variant } = event.target.dataset;
  if (!variant) return;
  chosen[variant] = event.target.value;
  document.documentElement.dataset[variant] = chosen[variant];   // a list may be read by the CSS
  if (VARIANTS[variant].range) event.target.nextElementSibling.value = chosen[variant] + (VARIANTS[variant].unit ?? "");
  keepInAddress();
  applyVariables();
  // A list may change what the windows hold, not only their colours: the windows are drawn again.
  if (VARIANTS[variant].select) renderSheet();
});
// The controls of the windows: an element with data-action="name" calls ACTIONS[name](element, event),
// which returns true when the page must be drawn again.
document.getElementById("sheet").addEventListener("click", event => {
  const element = event.target.closest("[data-action]");
  if (element && ACTIONS[element.dataset.action]?.(element, event)) renderSheet();
});
document.getElementById("file-warning").hidden = location.protocol !== "file:";
