// The box of Download .build (2k6, specs.md, Downloading a build): a click on the file downloads it and opens,
// 3 px under the header, against its right edge, a box that says where the game reads the files, in the shade
// and the construction of the window of « N changes » (css/level-changes.css). Of three ways, D2: one folder, its
// system chosen (the owner, 2026-11-21). The folders of the FAQ (FAQ_FOLDERS, js/text-pages.js; 7b, from
// docs/backlog.md, accepted by the owner on 2026-12-01): Windows from %USERPROFILE%, Linux under the app id of the
// game on Steam, with its note for another library; the system of the browser first (Linux on Linux, Windows
// otherwise). Its copy as that of the FAQ (js/faq.js): the icon, then the word that rises, « Copied » or « Copy
// failed », so that a copy answers the same way everywhere. The game watches the folder (« Our automated File
// Watcher system has been designed to detect changes in the BuildPlanner directory »).

// The window whose box is open (its data-download-case), the system shown.
STATE.downloadOpen = false;
STATE.downloadSystem = "Windows";

// The folder of the system shown, on its block, the icon that copies it at its right, its note under it.
const folderOfTheSystem = () => {
  const [, folder, note] = FAQ_FOLDERS.find(([system]) => system === STATE.downloadSystem);
  return `<ul class="faq-folders dl-folders"><li>
  <div class="faq-path"><code>${breakableFolder(folder)}</code><button type="button" class="faq-path-copy" data-path="${escapeHtml(folder)}" aria-label="Copy the folder" title="Copy the folder">${icon(15, ICONS.copy)}</button></div>
  ${note ? `<span class="faq-folder-note">${note}</span>` : ""}</li>
  <li class="faq-announce" aria-live="polite"></li></ul>`;
};
// The switch of the system: its words without a box, as the switch of the weapon set under the tree.
const systemSwitch = () => `<span class="dl-systems">${FAQ_FOLDERS.map(([system]) =>
  `<button type="button" class="dl-system ${system === STATE.downloadSystem ? "is-current" : ""}" data-action="download-system" data-system="${system}">${system}</button>`).join("")}</span>`;
const DOWNLOAD_FOOT = '<p class="dl-foot">The game watches this folder: a file put there shows in its Build Planner.</p>';

// The box: « Where the game reads it » and the switch of the system (the one the browser runs on, at first), the
// folder of that system, what the game does with it.
const downloadBox = () => `<div class="dl-box" role="dialog" aria-label="Where the game reads the file">
  <p class="dl-head">Where the game reads it ${systemSwitch()}</p>
  ${folderOfTheSystem()}${DOWNLOAD_FOOT}
</div>`;

// The file opens its box, or closes it, and closes the other windows and menus: one at a time.
ACTIONS["download-toggle"] = element => {
  const owner = element.closest("[data-download-case]");
  if (!owner) return false;
  STATE.downloadOpen = STATE.downloadOpen === owner.dataset.downloadCase ? false : owner.dataset.downloadCase;
  STATE.changesOpen = false;
  STATE.buildsMenu = false;
  return true;
};
ACTIONS["download-system"] = element => {
  STATE.downloadSystem = element.dataset.system;
  return true;
};
// Esc, or a click outside the box and the file, closes it.
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && STATE.downloadOpen !== false) {
    STATE.downloadOpen = false;
    renderSheet();
  }
});
document.addEventListener("click", event => {
  if (STATE.downloadOpen === false || event.target.closest(".dl-box, .app-file")) return;
  STATE.downloadOpen = false;
  renderSheet();
});
