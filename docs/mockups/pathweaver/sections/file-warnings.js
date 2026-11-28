// The warnings that aren't unknown ids (4i1, the owner, 2026-11-28), in the About tab: an interval that can't be
// read (written as the file writes it: « [50, 10] », « 130 », « [] »), a support whose levels never meet its
// skill's, a level of more than 1,000 changes (a file made to cost: 139,797 supports at level 2, the review of
// 4h4), an entry ignored, its id longer than 200 bytes (a skill of an id of 500 KB with 69,048 supports, the
// review of 4g4c), its start only. None in the corpus: the cases are made up, on the leveling guide of the corpus
// and two of its gems the game data don't know. A known gem named as the game names it. A reason at the end of each line, the sticky note « ? » on each
// (the owner, 2026-11-28; js/about-tab.js).

const LONG_ID = "Metadata/Items/Gems/SkillGemAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
const BROKEN_WARNINGS = [
  ...BUILDS.abouts.warnings.warnings.slice(0, 2),
  { part: "interval", id: "Metadata/Items/Gems/SupportGemBrutality", name: "Brutality", where: "Rolling Slam", written: "[50, 10]" },
  { part: "interval", id: "Metadata/Items/Gems/SupportGemClarity", name: "Clarity", where: "Boneshatter", levels: [60, 80], skillLevels: [1, 40] },
  { part: "interval", id: "dexterity46", where: "", written: "130" },
  { part: "interval", id: "Doryani's Fist", where: "Gloves", written: "[]" },
  { part: "changes", level: 2, count: 139797 },
  { part: "ignored", id: LONG_ID.slice(0, 40), kind: "skill", where: "", supports: 69048, bytes: 512000 },
  { part: "ignored", id: LONG_ID.replace("SkillGem", "SupportGem").slice(0, 40), kind: "support", where: "Boneshatter", bytes: 2048 },
];
BUILDS.abouts.broken = { ...BUILDS.abouts.warnings, warnings: BROKEN_WARNINGS };
BUILDS.abouts.levelsOnly = { ...BUILDS.abouts.warnings, warnings: BROKEN_WARNINGS.filter(w => w.part === "interval").slice(0, 1) };

const brokenHeader = () => {
  const about = BUILDS.abouts.broken;
  return buildHeader(about, about.warnings.length, { name: about.file, size: abSize(about.size) });
};

addSection(() => ["The warnings that aren't unknown ids: levels that can't be read, a level of more than 1,000 changes, an entry ignored", [
  ["Every kind: two unknown gems, four levels, one level of changes, two entries ignored", aboutTabWindow("broken")],
  ["Only an interval that can't be read: its sentence alone", aboutTabWindow("levelsOnly")],
  ["At 1,920 px: their column, and « 9 warnings » in the header", wideWindow("about", wideAbout(STATE.level, "broken"), brokenHeader())],
]]);
