// The warnings that aren't unknown ids (4i1, the owner, 2026-11-28), in the About tab: an interval that can't be
// read (written as the file writes it: « [50, 10] », « 130 », « [1, 20, 40, …] », a list cut after its first three numbers), a support whose levels never meet its
// skill's, a level of more than 1,000 changes (a file made to cost: 1,200 supports at level 2; a file of more
// than 2,000 entries is refused, 4i2b), an entry ignored, its id longer than 200 bytes (a skill of an id of 500 KB with 600 supports, after
// the review of 4g4c), its start only. None in the corpus: the cases are made up, on the leveling guide of the corpus
// and two of its gems the game data don't know. A known gem named as the game names it. A reason at the end of each line, the sticky note « ? » on each
// (the owner, 2026-11-28; js/about-tab.js).

// The start of an id ignored is its first 200 bytes, as the core gives it (4i3).
const LONG_ID = `Metadata/Items/Gems/SkillGem${"A".repeat(600)}`;
const MAX_ID_BYTES = 200;
const WARNINGS_OF_EVERY_KIND = [
  ...BUILDS.abouts.warnings.warnings.slice(0, 2),
  { part: "interval", id: "Metadata/Items/Gems/SupportGemBrutality", name: "Brutality", where: "Rolling Slam", intervalWritten: [50, 10] },
  { part: "interval", id: "Metadata/Items/Gems/SupportGemClarity", name: "Clarity", where: "Boneshatter", levels: [60, 80], skillLevels: [1, 40] },
  { part: "interval", id: "dexterity46", where: "", intervalWritten: 130 },
  { part: "interval", id: "Doryani's Fist", where: "Gloves", intervalWritten: [1, 20, 40, 60, 80] },
  { part: "changes", level: 2, changeCount: 1200 },
  { part: "ignored", id: LONG_ID.slice(0, MAX_ID_BYTES), entryKind: "skill", where: "", supportCount: 600, idLengthInBytes: 512000 },
  { part: "ignored", id: LONG_ID.replace("SkillGem", "SupportGem").slice(0, MAX_ID_BYTES), entryKind: "support", where: "Boneshatter", idLengthInBytes: 630 },
];
BUILDS.abouts.everyKind = { ...BUILDS.abouts.warnings, warnings: WARNINGS_OF_EVERY_KIND };
// The game data that couldn't load (4i3): the ids aren't checked, which the panel says, over the warnings of the
// file if it has any, without a title when it has none.
BUILDS.abouts.gameDataFailed = { ...BUILDS.abouts.warnings, gameDataFailed: true, warnings: [] };
BUILDS.abouts.gameDataFailedWithLevels = { ...BUILDS.abouts.warnings, gameDataFailed: true, warnings: WARNINGS_OF_EVERY_KIND.filter(warning => warning.part === "interval").slice(0, 2) };
BUILDS.abouts.levelsOnly = { ...BUILDS.abouts.warnings, warnings: WARNINGS_OF_EVERY_KIND.filter(warning => warning.part === "interval").slice(0, 1) };

const everyKindHeader = () => {
  const about = BUILDS.abouts.everyKind;
  return buildHeader(about, about.warnings.length, { name: about.file, size: abByteCountWords(about.size) });
};

addSection(() => ["The warnings that aren't unknown ids: levels that can't be read, a level of more than 1,000 changes, an entry ignored", [
  ["Every kind: two unknown gems, four levels, one level of changes, two entries ignored", aboutTabWindow("everyKind")],
  ["Only an interval that can't be read: its sentence alone", aboutTabWindow("levelsOnly")],
  ["The game data couldn't load, no warning of the file: the sentence alone, no title", aboutTabWindow("gameDataFailed")],
  ["The game data couldn't load, two levels that can't be read: « 2 warnings » over the sentence", aboutTabWindow("gameDataFailedWithLevels")],
  ["At 1,920 px: their column, and « 9 warnings » in the header", wideWindow("about", wideAbout(STATE.level, "everyKind"), everyKindHeader())],
]]);
