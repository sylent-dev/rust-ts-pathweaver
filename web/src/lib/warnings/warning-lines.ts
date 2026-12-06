// The lines of the warnings panel of the About tab (specs.md, Unknown and invalid entries; the
// About tab of the mock-up, js/about-tab.js): the warnings of the core and the ids the game data
// don't know, by part, a line each, each part in the order of the file but Levels, whose invalid
// intervals come before the supports outside their skill, two lists of the core.

import type {
	FirstAndLastLevels,
	IgnoredEntryWarning,
	InvalidIntervalWarning,
	LevelChangeCount,
	ReadBuild,
	ShownBuild,
	SupportOutsideItsSkillWarning,
	WarnedEntry,
	WrittenInterval
} from '#lib/core.ts';
import type { GameData } from '#lib/game-data/game-data.ts';
import { gemName, idEnd } from '#lib/game-data/names-of-ids.ts';
import { t, tAround } from '#lib/i18n.ts';
import { type GameDataState, loadedGameData, pageGameData } from '#lib/page/game-data.svelte.ts';
import { unknownIdsOf } from './unknown-ids.ts';

/**
 * The parts of the panel, in its order: Ascendancy, Passives, Gems, Uniques, Slots, Levels,
 * Changes, Ignored.
 */
const PARTS_IN_PANEL_ORDER = [
	'ascendancy',
	'passives',
	'gems',
	'uniques',
	'slots',
	'levels',
	'changes',
	'ignored'
] as const;

/** The parts of the ids the game data don't know, or the slots the game doesn't have. */
type UnknownIdPart = 'ascendancy' | 'gems' | 'uniques' | 'slots';

/** A part of the panel. */
export type WarningPart = (typeof PARTS_IN_PANEL_ORDER)[number];

/**
 * What a build tells of its warnings: its ascendancy, gems and hints, looked up, the core's, and
 * the passives the tree doesn't draw for it, which the build kept in the core reads along it.
 */
export type WarnedBuild = Pick<
	ShownBuild,
	'ascendancy' | 'gemEntries' | 'hintEntries' | 'warnings'
> & { readonly kept: Pick<ReadBuild['kept'], 'passivesNotDrawn'> };

/** Words around a name, which the page isolates from their direction. */
export interface WordsAroundName {
	readonly before: string;
	/**
	 * An id of the build, which a stranger wrote, or the name of a gem the game data know; none
	 * for words alone.
	 */
	readonly nameFromBuildOrGame: string | undefined;
	readonly after: string;
}

/** Why a line is a warning, at its end, and what follows from it, in its tooltip. */
export interface WarningReason {
	readonly words: string;
	readonly consequence: string;
}

/** The reasons of a warning, each two messages: `warnings-reason-…`, `warnings-consequence-…`. */
export type WarningReasonKind =
	'unreadable' | 'outside-its-skill' | 'crowded-level' | 'id-too-long' | 'other-ascendancy';

/** A line named whole: an unknown id, an entry whose levels can't apply, a crowded level. */
export interface NamedWarningLine {
	readonly kind: 'named';
	/** In semi-bold: the end of an id, the name of a gem the game data know, a level. */
	readonly name: string;
	/**
	 * The whole id the name stands for, in its tooltip, even when the name is all of it: a long
	 * one is cut in the line. None for a level.
	 */
	readonly wholeIdOfName: string | undefined;
	/** After the name, in the weak grey: the skill of a support, the slot of an item. */
	readonly whatCarriesIt: WordsAroundName | undefined;
	/**
	 * At the right, in the weak grey: its levels (as the file writes them when they can't be
	 * read), or its count of changes.
	 */
	readonly levelsOrCountWords: string | undefined;
	/** None for an unknown id, which the sentence over the parts explains. */
	readonly reason: WarningReason | undefined;
	/**
	 * What its sticky note « ? » explains in its tooltip: what follows from its reason, or the
	 * version of the game data that don't know its id.
	 */
	readonly markExplanation: string;
}

/** A line of an entry ignored: the start of its id, never its whole id, which may be a megabyte. */
export interface IgnoredEntryWarningLine {
	readonly kind: 'ignoredEntry';
	/** In semi-bold, followed by « … »: the start of its id the core gives. */
	readonly idStart: string;
	/** In the weak grey: « a skill, 600 supports », « a support on Boneshatter ». */
	readonly whatItIs: WordsAroundName;
	/** At the right, in the weak grey: the length of its id, « 500 KB », « 630 bytes ». */
	readonly idLengthWords: string;
	readonly reason: WarningReason;
	/** What its sticky note « ? » explains in its tooltip: what follows from its reason. */
	readonly markExplanation: string;
}

/** A line of the panel. */
export type WarningLine = NamedWarningLine | IgnoredEntryWarningLine;

/** The lines of a part. */
export interface WarningsOfPart {
	readonly part: WarningPart;
	readonly lines: readonly WarningLine[];
}

/** What the panel shows. */
export interface WarningsPanelContent {
	/**
	 * Whether the About tab draws the panel: when the build has a warning, or when the game data
	 * couldn't load, so that a build whose ids weren't checked never reads as sound.
	 */
	readonly isPanelDrawn: boolean;
	/** Every line of every part: « N warnings ». */
	readonly warningCount: number;
	/** The parts that have a line, in the order of the panel. */
	readonly partsWithWarnings: readonly WarningsOfPart[];
	/** The sentence over the parts. */
	readonly intro: string;
	/** Whether a line says its reason: the column of the reasons is drawn only then. */
	readonly someLineHasAReason: boolean;
}

/**
 * What the panel shows of the warnings of a build: those of the core, with the ids the game
 * data don't know once they have loaded; while they load, those of the core alone, the gems
 * named by the end of their id.
 */
export function warningsPanelContent(
	build: WarnedBuild,
	gameDataState: GameDataState
): WarningsPanelContent {
	const gameData = loadedGameData(gameDataState);
	const { warnings } = build;
	const linesWithAReason: Record<
		Exclude<WarningPart, UnknownIdPart | 'passives'>,
		WarningLine[]
	> = {
		levels: [
			...warnings.invalidIntervals.map((invalidInterval) =>
				invalidIntervalLine(invalidInterval, gameData)
			),
			...warnings.supportsOutsideTheirSkill.map((supportOutside) =>
				supportOutsideItsSkillLine(supportOutside, gameData)
			)
		],
		changes: warnings.crowdedLevels.map(crowdedLevelLine),
		ignored: warnings.ignoredEntries.map((ignoredEntry) => ignoredEntryLine(ignoredEntry, gameData))
	};
	const unknownIdLines = unknownIdLinesOf(build, gameData);
	const { lines: passiveLines, hasUnknownId: hasUnknownPassiveId } = passiveNotDrawnLinesOf(
		build,
		gameData
	);
	const linesByPart = { ...unknownIdLines, passives: passiveLines, ...linesWithAReason };
	const partsWithWarnings = PARTS_IN_PANEL_ORDER.map((part) => ({
		part,
		lines: linesByPart[part]
	})).filter(({ lines }) => lines.length > 0);
	const hasUnknownIds =
		Object.values(unknownIdLines).some((lines) => lines.length > 0) || hasUnknownPassiveId;
	const someLineHasAReason =
		Object.values(linesWithAReason).some((lines) => lines.length > 0) ||
		passiveLines.some(({ reason }) => reason !== undefined);
	const warningCount = partsWithWarnings.reduce((count, { lines }) => count + lines.length, 0);
	return {
		isPanelDrawn: warningCount > 0 || gameDataState.kind === 'failed',
		warningCount,
		partsWithWarnings,
		intro: introOf(hasUnknownIds, someLineHasAReason, gameDataState),
		someLineHasAReason
	};
}

/**
 * What the panel shows of the warnings of a build, with the game data of the page once they have
 * loaded (read in a `$derived`, it follows their load): the panel and « N warnings » of the
 * header read the same count.
 */
export function pageWarningsPanelContent(build: WarnedBuild): WarningsPanelContent {
	return warningsPanelContent(build, pageGameData.state);
}

/**
 * The lines of the ids the game data don't know and of the slots the game doesn't have, none
 * while the game data aren't there, whose version the sentence over them names.
 */
function unknownIdLinesOf(
	build: WarnedBuild,
	gameData: GameData | undefined
): Record<UnknownIdPart, WarningLine[]> {
	if (gameData === undefined) {
		return { ascendancy: [], gems: [], uniques: [], slots: [] };
	}
	const { unknownAscendancyId, unknownGemEntries, unknownUniqueEntries, unknownSlotEntries } =
		unknownIdsOf(build, gameData);
	const notInGameData = t('warnings-not-in-game-data', { version: gameData.version });
	return {
		ascendancy:
			unknownAscendancyId === undefined
				? []
				: [
						unknownIdLine(
							unknownAscendancyId,
							{ whatCarriesIt: undefined, levelsOrCountWords: undefined },
							notInGameData
						)
					],
		gems: unknownGemEntries.map(({ id, supportedSkillId, ownLevels }) =>
			unknownIdLine(
				id,
				{
					whatCarriesIt:
						supportedSkillId === undefined
							? undefined
							: wordsAround(ON_SKILL, gemName(supportedSkillId, gameData)),
					levelsOrCountWords: ownLevelsWords(ownLevels)
				},
				notInGameData
			)
		),
		uniques: unknownUniqueEntries.map(({ uniqueName, slot, ownLevels }) =>
			unknownNameLine(
				uniqueName,
				{
					whatCarriesIt: wordsAround(ON_SLOT, slot),
					levelsOrCountWords: ownLevelsWords(ownLevels)
				},
				notInGameData
			)
		),
		slots: unknownSlotEntries.map(({ hint, ownLevels }) =>
			unknownNameLine(
				hint.slot,
				{ whatCarriesIt: undefined, levelsOrCountWords: ownLevelsWords(ownLevels) },
				notInGameData
			)
		)
	};
}

/**
 * The lines of the passives the tree doesn't draw for a build, none while the game data aren't
 * there: an id the tree doesn't have, as an unknown gem; a passive the game offers to another
 * ascendancy, named as the game names it, with that ascendancy and its reason. And whether an id
 * is unknown, which the sentence over the parts tells.
 */
function passiveNotDrawnLinesOf(
	build: WarnedBuild,
	gameData: GameData | undefined
): { lines: NamedWarningLine[]; hasUnknownId: boolean } {
	if (gameData === undefined) {
		return { lines: [], hasUnknownId: false };
	}
	const notInGameData = t('warnings-not-in-game-data', { version: gameData.version });
	const { passives } = build.kept.passivesNotDrawn(gameData.passiveTree.kept);
	const hasUnknownId = passives.some(({ reason }) => reason.kind === 'unknown');
	const lines = passives.map(({ id, ownLevels, reason }): NamedWarningLine => {
		const levelsOrCountWords = levelRangeWords(ownLevels);
		switch (reason.kind) {
			case 'unknown':
				return unknownIdLine(id, { whatCarriesIt: undefined, levelsOrCountWords }, notInGameData);
			case 'ofAnotherAscendancy': {
				const ascendancyName = gameData.ascendancy(reason.ascendancy)?.name ?? reason.ascendancy;
				return {
					kind: 'named',
					name: gameData.passiveText(id)?.name ?? id,
					wholeIdOfName: id,
					whatCarriesIt: wordsAround(OF_ASCENDANCY, ascendancyName),
					levelsOrCountWords,
					...reasonAndMarkExplanationOf('other-ascendancy')
				};
			}
		}
	});
	return { lines, hasUnknownId };
}

/** The levels of an entry at the right of its line, none when its interval is invalid. */
function ownLevelsWords(ownLevels: FirstAndLastLevels | undefined): string | undefined {
	return ownLevels === undefined ? undefined : levelRangeWords(ownLevels);
}

/**
 * The sentence over the parts: that the ids weren't checked when the game data couldn't load;
 * the version of the game data when an id is unknown.
 */
function introOf(
	hasUnknownIds: boolean,
	someLineHasAReason: boolean,
	gameDataState: GameDataState
): string {
	if (gameDataState.kind === 'failed') {
		return t('warnings-intro-game-data-failed');
	}
	if (!hasUnknownIds || gameDataState.kind === 'loading') {
		return t('warnings-intro-reasons-only');
	}
	const { version } = gameDataState.gameData;
	return someLineHasAReason
		? t('warnings-intro-unknown-ids-and-reasons', { version })
		: t('warnings-intro-unknown-ids', { version });
}

/** A message around a name, and the variable of the message that the name fills. */
interface MessageAroundName {
	readonly messageId: string;
	readonly nameVariable: string;
}

/** The skill a support is on. */
const ON_SKILL: MessageAroundName = { messageId: 'warnings-on-skill', nameVariable: 'skill' };

/** The skill a support is on, with the levels of the skill. */
const ON_SKILL_AT: MessageAroundName = { messageId: 'warnings-on-skill-at', nameVariable: 'skill' };

/** The ascendancy a passive is offered to. */
const OF_ASCENDANCY: MessageAroundName = {
	messageId: 'warnings-of-ascendancy',
	nameVariable: 'ascendancy'
};

/** The slot a hint is for. */
const ON_SLOT: MessageAroundName = { messageId: 'warnings-on-slot', nameVariable: 'slot' };

/** What an ignored support is: a support on its skill. */
const IGNORED_SUPPORT_ON: MessageAroundName = {
	messageId: 'warnings-ignored-support-on',
	nameVariable: 'skill'
};

/** What an ignored unique is: a unique on its slot. */
const IGNORED_UNIQUE_ON: MessageAroundName = {
	messageId: 'warnings-ignored-unique-on',
	nameVariable: 'slot'
};

/** The words of a message around a name from the build or the game. */
function wordsAround(
	{ messageId, nameVariable }: MessageAroundName,
	nameFromBuildOrGame: string,
	otherArguments: Record<string, number> = {}
): WordsAroundName {
	return { ...tAround(messageId, nameVariable, otherArguments), nameFromBuildOrGame };
}

/** The words of a message without a name. */
function wordsAlone(text: string): WordsAroundName {
	return { before: text, nameFromBuildOrGame: undefined, after: '' };
}

/** Levels that follow one another, `1–40`. */
function levelRangeWords({ first, last }: FirstAndLastLevels): string {
	return t('warnings-level-range', { first, last });
}

/** The numbers of an interval written as a list, cut after its first: `[1, 20, 40, …]`. */
function writtenIntervalWords(interval: WrittenInterval): string {
	if (interval.kind === 'level') {
		return String(interval.level);
	}
	const numbersShown = interval.firstNumbers.map(String);
	return `[${[...numbersShown, ...(interval.isCut ? ['…'] : [])].join(', ')}]`;
}

/**
 * The reason of a line and what follows from it, from their messages, which its sticky note
 * explains too.
 */
function reasonAndMarkExplanationOf(reasonKind: WarningReasonKind): {
	reason: WarningReason;
	markExplanation: string;
} {
	const consequence = t(`warnings-consequence-${reasonKind}`);
	return {
		reason: { words: t(`warnings-reason-${reasonKind}`), consequence },
		markExplanation: consequence
	};
}

/**
 * A line of an id the game data don't know, named by the end of its id, what carries it and its
 * own levels as given, without a reason, its sticky note saying the version of the game data.
 */
function unknownIdLine(
	id: string,
	carrierAndLevels: Pick<NamedWarningLine, 'whatCarriesIt' | 'levelsOrCountWords'>,
	notInGameData: string
): NamedWarningLine {
	return { ...unknownNameLine(id, carrierAndLevels, notInGameData), name: idEnd(id) };
}

/**
 * A line of a name the game data don't know, a unique or a slot, which isn't a path: named whole,
 * as `unknownIdLine` names an id.
 */
function unknownNameLine(
	name: string,
	carrierAndLevels: Pick<NamedWarningLine, 'whatCarriesIt' | 'levelsOrCountWords'>,
	notInGameData: string
): NamedWarningLine {
	return {
		kind: 'named',
		name,
		wholeIdOfName: name,
		...carrierAndLevels,
		reason: undefined,
		markExplanation: notInGameData
	};
}

/** The name of an entry and what carries it: a support on its skill, an item on its slot. */
function entryNameAndWhatCarriesIt(
	entry: WarnedEntry,
	gameData: GameData | undefined
): Pick<NamedWarningLine, 'name' | 'wholeIdOfName' | 'whatCarriesIt'> {
	switch (entry.kind) {
		case 'passive':
			return { name: entry.id, wholeIdOfName: entry.id, whatCarriesIt: undefined };
		case 'skill':
			return {
				name: gemName(entry.id, gameData),
				wholeIdOfName: entry.id,
				whatCarriesIt: undefined
			};
		case 'support':
			return {
				name: gemName(entry.id, gameData),
				wholeIdOfName: entry.id,
				whatCarriesIt: wordsAround(ON_SKILL, gemName(entry.skill, gameData))
			};
		case 'hint': {
			const { slot, item } = entry.hint;
			return item.kind === 'unnamed'
				? { name: slot, wholeIdOfName: slot, whatCarriesIt: undefined }
				: {
						name: item.name,
						wholeIdOfName: item.name,
						whatCarriesIt: wordsAround(ON_SLOT, slot)
					};
		}
	}
}

/** The line of an entry whose `level_interval` is invalid, the interval at the right as written. */
function invalidIntervalLine(
	{ entry, interval }: InvalidIntervalWarning,
	gameData: GameData | undefined
): NamedWarningLine {
	return {
		kind: 'named',
		...entryNameAndWhatCarriesIt(entry, gameData),
		levelsOrCountWords: writtenIntervalWords(interval),
		...reasonAndMarkExplanationOf('unreadable')
	};
}

/** The line of a support whose levels never meet those of its skill, its own at the right. */
function supportOutsideItsSkillLine(
	{ id, skill, supportLevels, skillLevels }: SupportOutsideItsSkillWarning,
	gameData: GameData | undefined
): NamedWarningLine {
	return {
		kind: 'named',
		name: gemName(id, gameData),
		wholeIdOfName: id,
		whatCarriesIt: wordsAround(ON_SKILL_AT, gemName(skill, gameData), {
			first: skillLevels.first,
			last: skillLevels.last
		}),
		levelsOrCountWords: levelRangeWords(supportLevels),
		...reasonAndMarkExplanationOf('outside-its-skill')
	};
}

/** The line of a level of more than 1,000 changes, its count of changes at the right. */
function crowdedLevelLine({ level, changeCount }: LevelChangeCount): NamedWarningLine {
	return {
		kind: 'named',
		name: t('warnings-crowded-level-name', { level }),
		wholeIdOfName: undefined,
		whatCarriesIt: undefined,
		levelsOrCountWords: t('warnings-change-count', { count: changeCount }),
		...reasonAndMarkExplanationOf('crowded-level')
	};
}

/** The length of an id in bytes, in kilobytes from 1,024 bytes. */
function idLengthWords(idLengthInBytes: number): string {
	const bytesInAKilobyte = 1024;
	return idLengthInBytes < bytesInAKilobyte
		? t('warnings-id-bytes', { bytes: idLengthInBytes })
		: t('warnings-id-kilobytes', { kilobytes: Math.round(idLengthInBytes / bytesInAKilobyte) });
}

/** What an entry ignored is, after the start of its id. */
function whatAnIgnoredEntryIs(
	entryKind: IgnoredEntryWarning['entryKind'],
	gameData: GameData | undefined
): WordsAroundName {
	switch (entryKind.kind) {
		case 'passive':
			return wordsAlone(t('warnings-ignored-passive'));
		case 'skill':
			return wordsAlone(t('warnings-ignored-skill', { count: entryKind.supportCount }));
		case 'support':
			return wordsAround(IGNORED_SUPPORT_ON, gemName(entryKind.skill, gameData));
		case 'slot':
			return wordsAlone(t('warnings-ignored-slot'));
		case 'unique':
			return wordsAround(IGNORED_UNIQUE_ON, entryKind.slot);
	}
}

/** The line of an entry ignored, the length of its id at the right. */
function ignoredEntryLine(
	{ idStart, idLengthInBytes, entryKind }: IgnoredEntryWarning,
	gameData: GameData | undefined
): IgnoredEntryWarningLine {
	return {
		kind: 'ignoredEntry',
		idStart,
		whatItIs: whatAnIgnoredEntryIs(entryKind, gameData),
		idLengthWords: idLengthWords(idLengthInBytes),
		...reasonAndMarkExplanationOf('id-too-long')
	};
}
