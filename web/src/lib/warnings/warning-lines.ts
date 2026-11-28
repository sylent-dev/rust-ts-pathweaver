// The lines of the warnings panel of the About tab (specs.md, Unknown and invalid entries; the
// About tab of the mock-up, js/about-tab.js): the warnings of the core and the ids the game data
// don't know, by part, a line each, each part in the order of the file but Levels, whose invalid
// intervals come before the supports outside their skill, two lists of the core.

import type {
	FirstAndLastLevels,
	IgnoredWarning,
	InvalidIntervalWarning,
	LevelChangeCount,
	OpenedBuild,
	SupportOutsideWarning,
	WarnedEntry,
	WrittenInterval
} from '#lib/core.ts';
import type { GameData } from '#lib/game-data/game-data.ts';
import { t, tAround } from '#lib/i18n.ts';
import { type GameDataState, pageGameData } from '#lib/page/game-data.svelte.ts';
import { unknownIdsOf } from './unknown-ids.ts';

/**
 * The parts of the panel, in its order: Ascendancy, Gems, Levels, Changes, Ignored. The unknown
 * passives (after Ascendancy), uniques and slots (after Gems) come with their game data (5, 6).
 */
const PARTS_IN_PANEL_ORDER = ['ascendancy', 'gems', 'levels', 'changes', 'ignored'] as const;

/** A part of the panel. */
export type WarningPart = (typeof PARTS_IN_PANEL_ORDER)[number];

/** What a build tells of its warnings: its ascendancy and its gems, looked up, and those of the core. */
export type WarnedBuild = Pick<OpenedBuild, 'ascendancy' | 'gemEntries' | 'warnings'>;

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

/** The reasons of a warning, each a pair of messages: `warnings-reason-…`, `warnings-consequence-…`. */
type WarningReasonKind = 'unreadable' | 'outside-its-skill' | 'crowded-level' | 'id-too-long';

/** A line named whole: an unknown id, an entry whose levels can't apply, a crowded level. */
export interface NamedWarningLine {
	readonly kind: 'named';
	/** In semi-bold: the end of an id, the name of a gem the game data know, a level. */
	readonly name: string;
	/** The whole id the name stands for, in its tooltip; none when the name is all of it. */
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
	/**
	 * What the sticky note « ? » of a line without a reason explains: the version of the game
	 * data that don't know its id; empty while they aren't there, when no id is looked up.
	 */
	readonly unknownIdExplanation: string;
}

/**
 * The id of the warnings panel in the page, where « N warnings » of the header leads, so that it
 * scrolls the About tab to it.
 */
export const WARNINGS_PANEL_ID = 'warnings';

/** The game data a line reads its names from, none while they load or when they couldn't. */
type GameDataIfLoaded = GameData | undefined;

/**
 * What the panel shows of the warnings of a build: those of the core, with the ids the game
 * data don't know once they have loaded; while they load, those of the core alone, the gems
 * named by the end of their id.
 */
export function warningsPanelContent(
	build: WarnedBuild,
	gameDataState: GameDataState
): WarningsPanelContent {
	const gameData = gameDataState.kind === 'loaded' ? gameDataState.gameData : undefined;
	const { warnings } = build;
	const linesWithAReason: Record<Exclude<WarningPart, 'ascendancy' | 'gems'>, WarningLine[]> = {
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
	const linesByPart = { ...unknownIdLines, ...linesWithAReason };
	const partsWithWarnings = PARTS_IN_PANEL_ORDER.map((part) => ({
		part,
		lines: linesByPart[part]
	})).filter(({ lines }) => lines.length > 0);
	const hasUnknownIds = unknownIdLines.ascendancy.length + unknownIdLines.gems.length > 0;
	const someLineHasAReason = Object.values(linesWithAReason).some((lines) => lines.length > 0);
	const warningCount = partsWithWarnings.reduce((count, { lines }) => count + lines.length, 0);
	return {
		isPanelDrawn: warningCount > 0 || gameDataState.kind === 'failed',
		warningCount,
		partsWithWarnings,
		intro: introOf(hasUnknownIds, someLineHasAReason, gameDataState),
		someLineHasAReason,
		unknownIdExplanation:
			gameData === undefined ? '' : t('warnings-not-in-game-data', { version: gameData.version })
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

/** The lines of the ids the game data don't know, none while they aren't there. */
function unknownIdLinesOf(
	build: WarnedBuild,
	gameData: GameDataIfLoaded
): Record<'ascendancy' | 'gems', WarningLine[]> {
	if (gameData === undefined) {
		return { ascendancy: [], gems: [] };
	}
	const { unknownAscendancyId, unknownGemEntries } = unknownIdsOf(build, gameData);
	return {
		ascendancy:
			unknownAscendancyId === undefined
				? []
				: [unknownIdLine(unknownAscendancyId, undefined, undefined)],
		gems: unknownGemEntries.map(({ id, supportedSkillId, ownLevels }) =>
			unknownIdLine(
				id,
				supportedSkillId === undefined
					? undefined
					: wordsAround('warnings-on-skill', 'skill', gemName(supportedSkillId, gameData)),
				ownLevels === undefined ? undefined : levelRangeWords(ownLevels)
			)
		)
	};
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

/**
 * The end of an id, past its last « / », as the panel names what the game data don't know
 * (`Metadata/Items/Gems/SkillGemBoneshatter` is `SkillGemBoneshatter`); the whole id when
 * nothing follows its last « / ». The same rule as `IgnoredEntry::id_start` of the core
 * (`crates/build-file/src/ignored.rs`), which gives the start of an id ignored, tested on the
 * same cases: the page names an id the core lets cross whole, the core cuts one that mustn't.
 */
export function idEnd(id: string): string {
	return id.slice(id.lastIndexOf('/') + 1) || id;
}

/** The name of a gem: the game's when the game data know it, else the end of its id. */
function gemName(id: string, gameData: GameDataIfLoaded): string {
	return gameData?.gem(id)?.name ?? idEnd(id);
}

/** A name that stands for a whole id, which its tooltip gives when it is only a part of it. */
function nameStandingForId(
	name: string,
	id: string
): Pick<NamedWarningLine, 'name' | 'wholeIdOfName'> {
	return { name, wholeIdOfName: name === id ? undefined : id };
}

/** The words of a message around a name from the build or the game. */
function wordsAround(
	messageId: string,
	variable: string,
	nameFromBuildOrGame: string,
	otherArguments: Record<string, number> = {}
): WordsAroundName {
	return { ...tAround(messageId, variable, otherArguments), nameFromBuildOrGame };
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

/** The reason of a line, and what follows from it, from their messages. */
function reasonOf(reasonKind: WarningReasonKind): WarningReason {
	return {
		words: t(`warnings-reason-${reasonKind}`),
		consequence: t(`warnings-consequence-${reasonKind}`)
	};
}

/** A line of an id the game data don't know, named by the end of its id, without a reason. */
function unknownIdLine(
	id: string,
	whatCarriesIt: WordsAroundName | undefined,
	ownLevelsWords: string | undefined
): NamedWarningLine {
	return {
		kind: 'named',
		...nameStandingForId(idEnd(id), id),
		whatCarriesIt,
		levelsOrCountWords: ownLevelsWords,
		reason: undefined
	};
}

/** The name of an entry and what carries it: a support on its skill, an item on its slot. */
function entryNameAndWhatCarriesIt(
	entry: WarnedEntry,
	gameData: GameDataIfLoaded
): Pick<NamedWarningLine, 'name' | 'wholeIdOfName' | 'whatCarriesIt'> {
	switch (entry.kind) {
		case 'passive':
			return { ...nameStandingForId(entry.id, entry.id), whatCarriesIt: undefined };
		case 'skill':
			return {
				...nameStandingForId(gemName(entry.id, gameData), entry.id),
				whatCarriesIt: undefined
			};
		case 'support':
			return {
				...nameStandingForId(gemName(entry.id, gameData), entry.id),
				whatCarriesIt: wordsAround('warnings-on-skill', 'skill', gemName(entry.skill, gameData))
			};
		case 'hint': {
			const { slot, item } = entry.hint;
			return item.kind === 'unnamed'
				? { ...nameStandingForId(slot, slot), whatCarriesIt: undefined }
				: {
						...nameStandingForId(item.name, item.name),
						whatCarriesIt: wordsAround('warnings-on-slot', 'slot', slot)
					};
		}
	}
}

/** The line of an entry whose `level_interval` is invalid, the interval at the right as written. */
function invalidIntervalLine(
	{ entry, interval }: InvalidIntervalWarning,
	gameData: GameDataIfLoaded
): NamedWarningLine {
	return {
		kind: 'named',
		...entryNameAndWhatCarriesIt(entry, gameData),
		levelsOrCountWords: writtenIntervalWords(interval),
		reason: reasonOf('unreadable')
	};
}

/** The line of a support whose levels never meet those of its skill, its own at the right. */
function supportOutsideItsSkillLine(
	{ id, skill, supportLevels, skillLevels }: SupportOutsideWarning,
	gameData: GameDataIfLoaded
): NamedWarningLine {
	return {
		kind: 'named',
		...nameStandingForId(gemName(id, gameData), id),
		whatCarriesIt: wordsAround('warnings-on-skill-at', 'skill', gemName(skill, gameData), {
			first: skillLevels.first,
			last: skillLevels.last
		}),
		levelsOrCountWords: levelRangeWords(supportLevels),
		reason: reasonOf('outside-its-skill')
	};
}

/** The line of a level of more than 1,000 changes, its count of changes at the right. */
function crowdedLevelLine({ level, changes }: LevelChangeCount): NamedWarningLine {
	return {
		kind: 'named',
		name: t('warnings-crowded-level-name', { level }),
		wholeIdOfName: undefined,
		whatCarriesIt: undefined,
		levelsOrCountWords: t('warnings-change-count', { count: changes }),
		reason: reasonOf('crowded-level')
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
function ignoredEntryKindWords(
	entryKind: IgnoredWarning['entryKind'],
	gameData: GameDataIfLoaded
): WordsAroundName {
	switch (entryKind.kind) {
		case 'passive':
			return wordsAlone(t('warnings-ignored-passive'));
		case 'skill':
			return wordsAlone(t('warnings-ignored-skill', { count: entryKind.supportCount }));
		case 'support':
			return wordsAround(
				'warnings-ignored-support-on',
				'skill',
				gemName(entryKind.skill, gameData)
			);
		case 'slot':
			return wordsAlone(t('warnings-ignored-slot'));
		case 'unique':
			return wordsAround('warnings-ignored-unique-on', 'slot', entryKind.slot);
	}
}

/** The line of an entry ignored, the length of its id at the right. */
function ignoredEntryLine(
	{ idStart, idLengthInBytes, entryKind }: IgnoredWarning,
	gameData: GameDataIfLoaded
): IgnoredEntryWarningLine {
	return {
		kind: 'ignoredEntry',
		idStart,
		whatItIs: ignoredEntryKindWords(entryKind, gameData),
		idLengthWords: idLengthWords(idLengthInBytes),
		reason: reasonOf('id-too-long')
	};
}
