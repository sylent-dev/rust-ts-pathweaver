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
 * A part of the panel, in the order of the panel: Ascendancy, Passives, Gems, Uniques, Slots,
 * Levels, Changes, Ignored. The unknown passives, uniques and slots come with their game data (5,
 * 6).
 */
export type WarningPart = 'ascendancy' | 'gems' | 'levels' | 'changes' | 'ignored';

/** Words around a name written by a stranger, which the page isolates from their direction. */
export interface WordsAroundStrangerName {
	readonly before: string;
	/** An id of the file, or the name of a gem the game data know; none for words alone. */
	readonly strangerName: string | undefined;
	readonly after: string;
}

/** Why a line is a warning, at its end, and what follows from it, in its tooltip. */
export interface WarningReason {
	readonly words: string;
	readonly consequence: string;
}

/** A line of the panel. */
export interface WarningLine {
	/** In semi-bold: the end of an id, the name of a gem the game data know, a level. */
	readonly name: string;
	/** The whole id the name stands for, in its tooltip; none when the name is all of it. */
	readonly wholeIdOfName: string | undefined;
	/** Whether the name is the start of an id, followed by « … ». */
	readonly isNameCut: boolean;
	/** After the name, in the weak grey: the skill of a support, the slot of an item. */
	readonly whatCarriesIt: WordsAroundStrangerName | undefined;
	/** After the start of the id of an entry ignored, in the weak grey: « a skill, 600 supports ». */
	readonly whatItIs: WordsAroundStrangerName | undefined;
	/**
	 * At the right, in the weak grey: its levels (as the file writes them when they can't be
	 * read), its count of changes, or the count of bytes of its id.
	 */
	readonly levelsOrCountWords: string | undefined;
	/** None for an unknown id, which the sentence over the parts explains. */
	readonly reason: WarningReason | undefined;
	/**
	 * The tooltip of its sticky note « ? »: what follows from its reason, or, for an unknown id,
	 * the version of the game data that don't know it.
	 */
	readonly markTooltip: string;
}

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
	build: Pick<OpenedBuild, 'ascendancy' | 'gemEntries' | 'warnings'>,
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
	const linesOfPart = { ...unknownIdLines, ...linesWithAReason };
	const partOrder: readonly WarningPart[] = ['ascendancy', 'gems', 'levels', 'changes', 'ignored'];
	const partsWithWarnings = partOrder
		.map((part) => ({ part, lines: linesOfPart[part] }))
		.filter(({ lines }) => lines.length > 0);
	const hasUnknownIds = unknownIdLines.ascendancy.length + unknownIdLines.gems.length > 0;
	const someLineHasAReason = Object.values(linesWithAReason).some((lines) => lines.length > 0);
	const warningCount = partsWithWarnings.reduce((count, { lines }) => count + lines.length, 0);
	return {
		isPanelDrawn: warningCount > 0 || gameDataState.kind === 'failed',
		warningCount,
		partsWithWarnings,
		intro: introOf(hasUnknownIds, someLineHasAReason, gameDataState),
		someLineHasAReason
	};
}

/** The lines of the ids the game data don't know, none while they aren't there. */
function unknownIdLinesOf(
	build: Pick<OpenedBuild, 'ascendancy' | 'gemEntries'>,
	gameData: GameDataIfLoaded
): Record<'ascendancy' | 'gems', WarningLine[]> {
	if (gameData === undefined) {
		return { ascendancy: [], gems: [] };
	}
	const { unknownAscendancyId, unknownGemEntries } = unknownIdsOf(build, gameData);
	const { version } = gameData;
	return {
		ascendancy:
			unknownAscendancyId === undefined
				? []
				: [unknownIdLine(unknownAscendancyId, undefined, undefined, version)],
		gems: unknownGemEntries.map(({ id, supportedSkillId, ownLevels }) =>
			unknownIdLine(
				id,
				supportedSkillId === undefined
					? undefined
					: wordsAround('warnings-on-skill', 'skill', gemName(supportedSkillId, gameData)),
				ownLevels === undefined ? undefined : levelsWords(ownLevels),
				version
			)
		)
	};
}

/**
 * What the panel shows of the warnings of a build, with the game data of the page once they have
 * loaded (read in a `$derived`, it follows their load): the panel and « N warnings » of the
 * header read the same count.
 */
export function pageWarningsPanelContent(
	build: Pick<OpenedBuild, 'ascendancy' | 'gemEntries' | 'warnings'>
): WarningsPanelContent {
	return warningsPanelContent(build, pageGameData.state);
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
 * nothing follows its last « / ».
 */
export function idEnd(id: string): string {
	return id.slice(id.lastIndexOf('/') + 1) || id;
}

/** The name of a gem: the game's when the game data know it, else the end of its id. */
function gemName(id: string, gameData: GameDataIfLoaded): string {
	return gameData?.gem(id)?.name ?? idEnd(id);
}

/** A name that stands for a whole id, which its tooltip gives when it is only a part of it. */
function nameStandingForId(name: string, id: string): Pick<WarningLine, 'name' | 'wholeIdOfName'> {
	return { name, wholeIdOfName: name === id ? undefined : id };
}

/** The words of a message around a name of a stranger. */
function wordsAround(
	messageId: string,
	variable: string,
	strangerName: string,
	otherArguments: Record<string, number> = {}
): WordsAroundStrangerName {
	return { ...tAround(messageId, variable, otherArguments), strangerName };
}

/** The words of a message without a name of a stranger. */
function wordsAlone(text: string): WordsAroundStrangerName {
	return { before: text, strangerName: undefined, after: '' };
}

/** Levels that follow one another, `1–40`. */
function levelsWords({ first, last }: FirstAndLastLevels): string {
	return t('warnings-levels', { first, last });
}

/** The numbers of an interval written as a list, cut after its first: `[1, 20, 40, …]`. */
function writtenIntervalWords(interval: WrittenInterval): string {
	if (interval.kind === 'level') {
		return String(interval.level);
	}
	const numbersShown = interval.firstNumbers.map(String);
	return `[${[...numbersShown, ...(interval.isCut ? ['…'] : [])].join(', ')}]`;
}

/** What a line writes, before its reason and the tooltip of its sticky note. */
type LineWithoutReason = Omit<WarningLine, 'reason' | 'markTooltip'>;

/**
 * A line with its reason, from their messages (`warnings-reason-…`, `warnings-consequence-…`),
 * what follows from it in the tooltip of its sticky note too.
 */
function lineWithReason(lineWithoutReason: LineWithoutReason, reasonName: string): WarningLine {
	const reason = {
		words: t(`warnings-reason-${reasonName}`),
		consequence: t(`warnings-consequence-${reasonName}`)
	};
	return { ...lineWithoutReason, reason, markTooltip: reason.consequence };
}

/**
 * A line of an id the game data of `version` don't know, named by the end of its id, without
 * a reason.
 */
function unknownIdLine(
	id: string,
	whatCarriesIt: WordsAroundStrangerName | undefined,
	ownLevelsWords: string | undefined,
	version: string
): WarningLine {
	return {
		...nameStandingForId(idEnd(id), id),
		isNameCut: false,
		whatCarriesIt,
		whatItIs: undefined,
		levelsOrCountWords: ownLevelsWords,
		reason: undefined,
		markTooltip: t('warnings-not-in-game-data', { version })
	};
}

/** The name of an entry and what carries it: a support on its skill, an item on its slot. */
function entryNameAndWhatCarriesIt(
	entry: WarnedEntry,
	gameData: GameDataIfLoaded
): Pick<WarningLine, 'name' | 'wholeIdOfName' | 'whatCarriesIt'> {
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
): WarningLine {
	return lineWithReason(
		{
			...entryNameAndWhatCarriesIt(entry, gameData),
			isNameCut: false,
			whatItIs: undefined,
			levelsOrCountWords: writtenIntervalWords(interval)
		},
		'unreadable'
	);
}

/** The line of a support whose levels never meet those of its skill, its own at the right. */
function supportOutsideItsSkillLine(
	{ id, skill, supportLevels, skillLevels }: SupportOutsideWarning,
	gameData: GameDataIfLoaded
): WarningLine {
	return lineWithReason(
		{
			...nameStandingForId(gemName(id, gameData), id),
			isNameCut: false,
			whatCarriesIt: wordsAround('warnings-on-skill-at', 'skill', gemName(skill, gameData), {
				first: skillLevels.first,
				last: skillLevels.last
			}),
			whatItIs: undefined,
			levelsOrCountWords: levelsWords(supportLevels)
		},
		'outside-its-skill'
	);
}

/** The line of a level of more than 1,000 changes, its count of changes at the right. */
function crowdedLevelLine({ level, changes }: LevelChangeCount): WarningLine {
	return lineWithReason(
		{
			name: t('warnings-level', { level }),
			wholeIdOfName: undefined,
			isNameCut: false,
			whatCarriesIt: undefined,
			whatItIs: undefined,
			levelsOrCountWords: t('warnings-change-count', { count: changes })
		},
		'crowded-level'
	);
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
): WordsAroundStrangerName {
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

/**
 * An entry ignored: the start of its id the core gives (past its last « / » among its first 200
 * bytes), never its whole id, the count of bytes of its id at the right.
 */
function ignoredEntryLine(
	{ idStart, idLengthInBytes, entryKind }: IgnoredWarning,
	gameData: GameDataIfLoaded
): WarningLine {
	return lineWithReason(
		{
			name: idStart,
			wholeIdOfName: undefined,
			isNameCut: true,
			whatCarriesIt: undefined,
			whatItIs: ignoredEntryKindWords(entryKind, gameData),
			levelsOrCountWords: idLengthWords(idLengthInBytes)
		},
		'id-too-long'
	);
}
