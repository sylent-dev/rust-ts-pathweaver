// The notices (2l3, css/notices.css; specs.md, Window layout): the files refused while a build
// opens, private browsing (the notice of a damaged share link left with the link, out of version 1,
// the owner, 2026-11-18). Each stays until it is closed. A band under the
// band of the site, over the band of the open builds (the owner, 2026-11-18: a tab touches the
// page it shows), so that a notice is at the same place on every page. The first visit has no
// bands: there, the zone says what went wrong, and its foot that nothing is kept.

// A notice: `kind` error (the red of the errors) or info (grey: private browsing isn't an error,
// Pathweaver works the same); no icon, the shade and the words say it (the owner, 2026-11-18); the
// files refused, each its name and its reason (no text of the line of the error: the owner,
// 2026-11-23), without a
// title that would count them (the owner, 2026-11-18: the list says it), four at most, from five
// the first three and « and N more » as in the zone of the first visit (the owner, 2026-11-23);
// or a title and a note;
// its close button, a square in the corner.
const noticeFile = ([name, reason]) => `<li>${escapeHtml(name)} <span class="app-notice-reason">${reason}</span></li>`;
const notice = ({ kind = "error", title = "", files = [], note = "" }) => `<div class="app-notice is-${kind}" role="${kind === "error" ? "alert" : "status"}">
    <div class="app-notice-text">${title ? `<strong>${title}</strong>` : ""}${files.length ? `<ul>${files.map(noticeFile).join("")}</ul>` : ""}${note ? `<span class="app-notice-note">${note}</span>` : ""}</div>
    <button type="button" class="app-notice-close" aria-label="Close" title="Close">${icon(16, ICONS.close)}</button>
  </div>`;
// The notices of a window, the errors first.
const notices = list => `<div class="app-notices">${list.join("")}</div>`;

const NOTICES = {
  refused: notice({ files: [
    ["passive-tree.png", "isn't a text file"],
    ["Ritualist poison.build", "isn't valid JSON at line 12"],
    ["Mercenary.build", "has a value of the wrong type at skills[2].level"]] }),
  refusedOne: notice({ files: [["notes.txt", "isn't valid JSON at line 1"]] }),
  // Shown at every visit: a private window forgets everything once closed, its close included.
  private: notice({ kind: "info", title: "This browser keeps nothing",
    note: "Private browsing: the builds you open will be gone once it's closed. Download .build keeps the file of a build." }),
};

// The page of a build with its notices between the two bands.
const noticeWindow = list => `<div class="app-window" style="width:960px">${siteBand()}${notices(list)}${buildsBand(960)}${buildHeader()}${levelBand()}${buildTabs()}${overview()}</div>`;

addSection(() => ["Notices · private browsing: the same band as the files refused",
  [["Private browsing: grey, not an error; Pathweaver works the same; shown at every visit", noticeWindow([NOTICES.private])],
   ["Private browsing at the first visit: its place to be decided with the library (docs/backlog.md); the old line drawn here", dropHome({ local: HOME_TEXT.private })],
   ["Both at once: the error first", noticeWindow([NOTICES.refusedOne, NOTICES.private])]]]);

addSection(() => ["Notices · the files refused while a build opens: a band between the two bands, until it is closed",
  [["Four files dropped, one build opened and shown: the notice names the three others and why; hover its close button", noticeWindow([NOTICES.refused])],
   ["One file refused", noticeWindow([NOTICES.refusedOne])]]]);
