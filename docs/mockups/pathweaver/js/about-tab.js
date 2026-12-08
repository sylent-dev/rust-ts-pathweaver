// The About tab (2k3): what the file says of the build besides its levels, where « N warnings » of the header leads (specs.md,
// The header of a build, Unknown and invalid entries, Downloading a build). H2 of twelve variants at four
// temperatures (the owner, 2026-11-21; the others in the history of Git): a colophon at the left, on a pane as
// dark as a slot, as the Inventory tab: the portrait the width of the pane, from its top (the square inside the
// disc at the centre of the tree, cut large from the art of the game: the small one grown was blurred), the name, the author and the ascendancy, the levels, the
// entries, the guide, the file; the description at the right, at the width of a page of text, the warnings
// under it. The cases (BUILDS.abouts, tools/make-data.py): the build shown, the longest description of the
// corpus and a link; a leveling guide without description nor link, 18 gems the game data don't know; an
// Amazon whose links are written in its description.

const AB_PARTS = { ascendancy: "Ascendancy", passive: "Passives", gem: "Gems", unique: "Uniques", slot: "Slots", interval: "Levels", changes: "Changes", ignored: "Ignored" };
const abIdEnd = id => String(id).split("/").pop();
// A size in kilobytes, in bytes under one (4i3: an id ignored of 630 bytes read « 1 KB », one of 201 « 0 KB »).
const abByteCountWords = bytes => (bytes < 1024 ? `${bytes} bytes` : `${Math.round(bytes / 1024)} KB`);
const abCounts = about => [plural(about.counts.passives, "passive"), plural(about.counts.skills, "skill"), plural(about.counts.supports, "support"), plural(about.counts.hints, "item")];
const abTitle = text => `<h3 class="ab-title app-title">${text}</h3>`;

// The links (the owner, 2026-11-21): only what starts with https://, in a new tab that keeps no hold on the
// page, the whole address in its tooltip. An address the author wrote in the description is a link where it is,
// the words, colours and styles of the author kept.
// An address ends at a space, a quote, a tag or a brace of the markup (« <u>{https://…} »), never on a mark of
// punctuation that closes the sentence.
const AB_URL = /https:\/\/[^\s<>"'{}]+[^\s<>"'{}.,;:!?)]/g;
// An address of the description as a chip of its site (4g3, its third review; the owner, 2026-11-24: its letters
// in the text, which a space of one pixel or a tag that changes nothing on screen made to read as another address
// than the one opened, and plain text set aside), computed from the address it opens, so that no text around it
// can lengthen or change what it reads; its whole address in its tooltip.
// The site is the host the browser reads, without `www.` when a name with a dot follows it (www.com stays whole);
// past 40 characters, its end only, after an ellipsis, as the address bar of a browser cuts a long site: its true
// domain is at its end, and its start may be chosen to read as another (4g3, its fourth review, the owner,
// 2026-11-24: an ellipsis at its end hid the domain, and a chip on several lines crowded the guide). An address
// whose site the browser can't read stays text.
const AB_SITE_KEPT = 40;
function abSite(url, kept = AB_SITE_KEPT) {
  if (!URL.canParse(url)) return undefined;
  const { host } = new URL(url);
  const site = host.startsWith("www.") && host.slice(4).includes(".") ? host.slice(4) : host;
  return site.length > kept ? `…${site.slice(-(kept - 1))}` : site;
}
const abLink = url => {
  const site = abSite(url);
  return site === undefined ? url
    : `<a class="ab-chip" href="${url}" target="_blank" rel="noopener noreferrer" title="${url}">${escapeHtml(site)}</a>`;
};
const abLinked = html => html.replace(AB_URL, abLink);
// A description cut by the core at 1,000 pieces (4g3b, sections/cut-text.js) ends with « … » in the weak grey, a
// space after its last piece (the owner, 2026-11-24), one that never leaves it alone on a line; none after a line
// break, where it would only indent « … » (4g3b, its review).
const AB_CUT = '&nbsp;<span class="app-weak">…</span>';
const abDescription = about => (about.description
  ? `<div class="ab-desc">${abLinked(markupHtml(about.description.replace(/\r/g, "")))}${about.isCut ? AB_CUT : ""}</div>`
  : '<p class="ab-none app-weak">The author wrote no description.</p>');
// A link of the guide in the look of « Download .build » (the owner, 2026-11-21: no icon, the same hover): its
// site alone in the accent, turning to the colour of the text on hover; its whole address in its tooltip (the
// rest of the address written under it set aside: not pretty). Its site read as a chip reads it, on one line, its
// end only past 28 characters, what the pane holds of usual letters under its title, a site of wide letters
// running over it, its true domain still at its end (4g4b, its third and fourth reviews: a site of 40
// characters ran 83 pixels over the description).
const AB_GUIDE_KEPT = 28;
function abGuideLink(url) {
  const site = abSite(url, AB_GUIDE_KEPT);
  return site === undefined ? `<span class="ab-link-text">${escapeHtml(url)}</span>`
    : `<a class="ab-link" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(url)}">${escapeHtml(site)}</a>`;
}
// The guide, one link: the link of the file, the one its author named; when it has none, the first address of the
// description, said to come from it (the owner, 2026-11-21: one guide, not two links to the same site; the Amazon
// of the corpus writes its guide, then its planner); else nothing.
function abGuide(about) {
  if (about.link) return about.link.startsWith("https://") ? abGuideLink(about.link) : `<span class="ab-link-text">${escapeHtml(about.link)}</span>`;
  const first = about.description.match(AB_URL)?.[0];
  return first ? `${abGuideLink(first)}<span class="ab-from app-weak">from the description</span>` : '<span class="app-weak">none</span>';
}
const abFile = about => `<button type="button" class="app-file ab-file" draggable="true" title="${escapeHtml(about.file)}">${fileIcon()}<span class="app-file-text"><span class="app-file-label">Download .build</span><small>${abByteCountWords(about.size)}</small></span></button>`;
// Where the game reads the builds (7b): the folders are those of the FAQ, two systems too long for a line, hence a
// link to its question, which opens it (/faq#build-in-game).
const abWhere = () => '<p class="ab-where app-weak">The game reads the builds of its Build Planner in a folder of its own: <a class="ab-where-link" href="#">the FAQ</a> says where.</p>';

// The warnings: « 18 warnings », as the button of the header, the whole title in the yellow of the sticky note
// (the owner, 2026-11-21: how many warnings a build has matters before starting it; « Warnings 18 », the number
// alone in the yellow, read oddly); then by part, « GEMS · 18 », the warnings of a part (12 gems in 18 warnings for the leveling
// guide of the corpus), each with the sticky note « ? », the end of the id, what carries it, its levels.
// The warnings that aren't unknown ids (4i1): the levels that can't be read, or a support's that never meet its
// skill's (« Levels »); a level of more than 1,000 changes (« Changes »); an entry ignored, its id longer than 200
// bytes (« Ignored »). Each line says its reason at its end, what follows from it in its tooltip; an unknown id
// says none, the sentence over the parts naming the version of the game data; the sticky note « ? » on every line,
// the sign of a warning in the yellow of « N warnings », its tooltip the reason of the line (the owner, 2026-11-28:
// a reason per line reads as one table, where a sentence per kind broke the list; « ! » on the note, a sign to
// guess without a legend, set aside).
const AB_UNKNOWN_PARTS = ["ascendancy", "passive", "gem", "unique", "slot"];
// A passive of an ascendancy the build doesn't name (5c7; ten passives of the Pathfinder in a file of Mobalytics that
// names a Deadeye): the game data know it, the tree of the build doesn't draw it. « other ascendancy » (the owner,
// 2026-12-06, of « not its ascendancy » and « not offered »).
const AB_REASONS = {
  passive: () => ["other ascendancy", "Not offered to the ascendancy of the build: the tree doesn't draw it, nor count it in the points spent. The window of « N changes » still lists it."],
  interval: warning => (warning.intervalWritten === undefined
    ? ["outside its skill", "Applies at no level: its levels never meet those of its skill."]
    : ["unreadable", "Applies at no level: its levels can't be read."]),
  changes: () => ["over 1,000", "No player changes this much at one level: the file may be broken. The window of the level lists its first 200 changes."],
  ignored: () => ["id too long", "An id of more than 200 bytes, which nothing in the game has: Pathweaver ignores its entry. The file downloaded keeps it."],
};
const abIsUnknown = warning => AB_UNKNOWN_PARTS.includes(warning.part) && warning.ascendancyOfIt === undefined;
const abMark = warning => (abIsUnknown(warning) ? UNKNOWN_MARK : `<span class="app-unknown" title="${AB_REASONS[warning.part](warning)[1]}">?</span>`);
const abLevels = levels => `${levels[0]}–${levels[1]}`;
// An interval as the file writes it, a list cut after its first three numbers (4i2b, the review of 4i2: one interval of
// a file of 1 MB may hold 524,000 numbers; a file of more than 2,000 entries is refused, so the lines of the panel are
// bounded already).
const AB_INTERVAL_NUMBERS_SHOWN = 3;
const abIntervalAsWritten = interval => {
  if (!Array.isArray(interval)) return String(interval);
  const numbersShown = interval.slice(0, AB_INTERVAL_NUMBERS_SHOWN);
  const isCut = interval.length > AB_INTERVAL_NUMBERS_SHOWN;
  return `[${[...numbersShown, ...(isCut ? ["…"] : [])].join(", ")}]`;
};
// What a line writes after its mark: the end of the id and what carries it, or the level of the changes; at its
// right, its levels, as written when they can't be read, the count of the changes, the length of the id.
function abWarningWords(warning) {
  if (warning.part === "changes") return [`<span class="ab-warning-name">Level ${warning.level}</span>`, plural(warning.changeCount, "change")];
  if (warning.part === "ignored") {
    const whatItIsWords = `a ${warning.entryKind}${warning.where ? ` on ${escapeHtml(abIdEnd(warning.where))}` : ""}${warning.supportCount ? `, ${plural(warning.supportCount, "support")}` : ""}`;
    // The start of the id, past its last « / » among its first 200 bytes, as an unknown id shows its end.
    return [`<span class="ab-warning-name ab-cut">${escapeHtml(abIdEnd(warning.id))}…</span><span class="app-weak">${whatItIsWords}</span>`, abByteCountWords(warning.idLengthInBytes)];
  }
  // A gem the game data know is named as the game names it (`name`), the end of its id otherwise.
  const nameWords = `<span class="ab-warning-name" title="${escapeHtml(warning.id)}">${escapeHtml(warning.name ?? abIdEnd(warning.id))}</span>`;
  const whatCarriesItWords = warning.ascendancyOfIt ? `<span class="app-weak">of the ${escapeHtml(warning.ascendancyOfIt)}</span>`
    : warning.where ? `<span class="app-weak">on ${escapeHtml(abIdEnd(warning.where))}${warning.skillLevels ? ` at ${abLevels(warning.skillLevels)}` : ""}</span>` : "";
  const levelsWords = warning.intervalWritten !== undefined ? abIntervalAsWritten(warning.intervalWritten) : warning.levels ? abLevels(warning.levels) : "";
  return [nameWords + whatCarriesItWords, levelsWords];
}
// The column of the reasons only when a line has one, so that a build of unknown ids alone shows as before.
function abWarningRow(warning, someLineHasAReason) {
  const [lineWords, levelsOrCountWords] = abWarningWords(warning);
  const [reason, consequence] = abIsUnknown(warning) ? ["", ""] : AB_REASONS[warning.part](warning);
  const reasonColumn = someLineHasAReason ? `<span class="ab-reason app-weak"${consequence ? ` title="${consequence}"` : ""}>${reason}</span>` : "";
  return `<li class="ab-warning">${abMark(warning)}${lineWords}${levelsOrCountWords ? `<span class="ab-warning-levels-or-count app-weak">${levelsOrCountWords}</span>` : ""}${reasonColumn}</li>`;
}
// The sentence over the parts: the version of the game data when an id is unknown, said of the lines without a
// reason when others have one; that the ids weren't checked when the game data couldn't load (4i3).
function abIntro(about, someLineHasAReason) {
  if (about.gameDataFailed) return `<p class="ab-intro app-weak">The game data couldn't load: the ids they don't know aren't listed.</p>`;
  const restOfTheBuild = "The rest of the build shows as usual.";
  const usualCause = "a file made for another version of the game is the usual cause.";
  const intro = !about.warnings.some(abIsUnknown) ? restOfTheBuild
    : someLineHasAReason ? `The ids without a reason aren't in the game data of ${BUILDS.treeVersion}: ${usualCause} ${restOfTheBuild}`
    : `Not in the game data of ${BUILDS.treeVersion}: ${usualCause} ${restOfTheBuild}`;
  return `<p class="ab-intro app-weak">${intro}</p>`;
}
function abWarnings(about) {
  const someLineHasAReason = !about.warnings.every(abIsUnknown);
  const partsWithWarnings = Object.keys(AB_PARTS).map(part => [part, about.warnings.filter(warning => warning.part === part)]).filter(([, warningsOfPart]) => warningsOfPart.length);
  // No title without a warning: the game data that couldn't load say so alone (4i3: « 0 warnings » over it read
  // as a contradiction).
  const title = about.warnings.length ? abTitle(`<span class="ab-warned">${plural(about.warnings.length, "warning")}</span>`) : "";
  return `${title}${abIntro(about, someLineHasAReason)}
  ${partsWithWarnings.map(([part, warningsOfPart]) => `<h4 class="ab-part">${AB_PARTS[part]} · ${warningsOfPart.length}</h4><ul class="ab-warnings">${warningsOfPart.map(warning => abWarningRow(warning, someLineHasAReason)).join("")}</ul>`).join("")}`;
}

// The watermark of the description (2k3b, the owner, 2026-11-21): the mark of a note of the author, filled,
// large, in the middle of the part (its outline set aside).
const abWatermark = () => `<svg class="ab-watermark" viewBox="0 0 16 16" aria-hidden="true">${ICONS.note}</svg>`;

// The colophon of a build: its portrait, its name, its levels, its entries, its guide and its file; each fact
// under its title, across the pane (C of three, the owner, 2026-11-25: one rule for every fact, the guide its
// width; the titles in a column beside the facts, the guide alone under its title, set aside).
const abColophon = about => `<aside class="ab-colophon-side"><img class="ab-portrait" src="pathweaver/img/portraits-about/${about.portrait}.webp" width="260" height="260" alt="">
    <h3 class="ab-name app-title">${buildName(about.name)}</h3>
    <p class="ab-by">${about.author ? `by ${escapeHtml(about.author)} · ` : ""}${escapeHtml(about.ascendancy)} <span class="app-weak">${escapeHtml(about.class)}</span></p>
    <dl class="ab-facts"><dt>Levels</dt><dd>${about.levels ? `${about.levels[0]}–${about.levels[1]}` : "a snapshot"}</dd><dt>Entries</dt><dd>${abCounts(about).join("<br>")}</dd><dt>Guide</dt><dd class="ab-guide">${abGuide(about)}</dd></dl>
    ${abFile(about)}</aside>`;

// The About tab of the build shown, or of a case (`source`, a key of BUILDS.abouts).
// The warnings before the description, where « N warnings » of the header leads (data-warnings, its anchor; the owner,
// 2026-11-21); `wide`, in a column of their own between the colophon and the description, only when there are
// any (2k4: 31 builds of the 32 of the corpus have none).
function aboutTab(level, source = "shown", { wide = false } = {}) {
  const about = BUILDS.abouts[source];
  const warnings = about.warnings.length || about.gameDataFailed ? `<div class="ab-warnings-part" data-warnings="">${abWarnings(about)}</div>` : "";
  return `<div class="app-about-tab"><div class="app-ab graph-paper"><div class="ab-colophon">
      ${abColophon(about)}
      ${wide && warnings ? `<div class="ab-aside">${warnings}</div>` : ""}
      <div class="ab-colophon-main">${abWatermark()}${!wide && warnings ? warnings : ""}${abDescription(about)}${abWhere()}</div>
    </div></div></div>`;
}
