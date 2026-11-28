// The lines of the warnings panel of the About tab (specs.md, Unknown and invalid entries; the
// About tab of the mock-up, js/about-tab.js): the warnings of the core and the ids the game data
// don't know, by part, each part in the order of the file, a line each.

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
import { pageGameData } from '#lib/page/game-data.svelte.ts';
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
	/** After the name, in the weak grey: what carries it, what it is. */
	readonly carrier: WordsAroundStrangerName | undefined;
	/** At the right, in the weak grey: its levels, its count of changes, the length of its id. */
	readonly rightColumnWords: string | undefined;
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
 * data don't know once they are there (`gameData`).
 */
export function warningsPanelContent(
	build: Pick<OpenedBuild, 'ascendancy' | 'gemEntries' | 'warnings'>,
	gameData: GameDataIfLoaded
): WarningsPanelContent {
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
	return {
		warningCount: partsWithWarnings.reduce((count, { lines }) => count + lines.length, 0),
		partsWithWarnings,
		intro: introOf(hasUnknownIds, someLineHasAReason, gameData),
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
	const { state } = pageGameData;
	return warningsPanelContent(build, state.kind === 'loaded' ? state.gameData : undefined);
}

/** The sentence over the parts: the version of the game data when an id is unknown. */
function introOf(
	hasUnknownIds: boolean,
	someLineHasAReason: boolean,
	gameData: GameDataIfLoaded
): string {
	if (!hasUnknownIds || gameData === undefined) {
		return t('warnings-intro-reasons-only');
	}
	const version = gameData.version;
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
	carrier: WordsAroundStrangerName | undefined,
	rightColumnWords: string | undefined,
	version: string
): WarningLine {
	return {
		...nameStandingForId(idEnd(id), id),
		isNameCut: false,
		carrier,
		rightColumnWords,
		reason: undefined,
		markTooltip: t('warnings-not-in-game-data', { version })
	};
}

/** The name of an entry and what carries it: a support on its skill, an item on its slot. */
function entryNameAndCarrier(
	entry: WarnedEntry,
	gameData: GameDataIfLoaded
): Pick<WarningLine, 'name' | 'wholeIdOfName' | 'carrier'> {
	switch (entry.kind) {
		case 'passive':
			return { ...nameStandingForId(entry.id, entry.id), carrier: undefined };
		case 'skill':
			return { ...nameStandingForId(gemName(entry.id, gameData), entry.id), carrier: undefined };
		case 'support':
			return {
				...nameStandingForId(gemName(entry.id, gameData), entry.id),
				carrier: wordsAround('warnings-on-skill', 'skill', gemName(entry.skill, gameData))
			};
		case 'hint': {
			const { slot, item } = entry.hint;
			return item.kind === 'unnamed'
				? { ...nameStandingForId(slot, slot), carrier: undefined }
				: {
						...nameStandingForId(item.name, item.name),
						carrier: wordsAround('warnings-on-slot', 'slot', slot)
					};
		}
	}
}

function invalidIntervalLine(
	{ entry, interval }: InvalidIntervalWarning,
	gameData: GameDataIfLoaded
): WarningLine {
	return lineWithReason(
		{
			...entryNameAndCarrier(entry, gameData),
			isNameCut: false,
			rightColumnWords: writtenIntervalWords(interval)
		},
		'unreadable'
	);
}

function supportOutsideItsSkillLine(
	{ id, skill, supportLevels, skillLevels }: SupportOutsideWarning,
	gameData: GameDataIfLoaded
): WarningLine {
	return lineWithReason(
		{
			...nameStandingForId(gemName(id, gameData), id),
			isNameCut: false,
			carrier: wordsAround('warnings-on-skill-at', 'skill', gemName(skill, gameData), {
				first: skillLevels.first,
				last: skillLevels.last
			}),
			rightColumnWords: levelsWords(supportLevels)
		},
		'outside-its-skill'
	);
}

function crowdedLevelLine({ level, changes }: LevelChangeCount): WarningLine {
	return lineWithReason(
		{
			name: t('warnings-level', { level }),
			wholeIdOfName: undefined,
			isNameCut: false,
			carrier: undefined,
			rightColumnWords: t('warnings-change-count', { count: changes })
		},
		'over-a-thousand'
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

/** An entry ignored: the start of its id past its last « / », never its whole id. */
function ignoredEntryLine(
	{ idStart, idLengthInBytes, entryKind }: IgnoredWarning,
	gameData: GameDataIfLoaded
): WarningLine {
	return lineWithReason(
		{
			name: idEnd(idStart),
			wholeIdOfName: undefined,
			isNameCut: true,
			carrier: ignoredEntryKindWords(entryKind, gameData),
			rightColumnWords: idLengthWords(idLengthInBytes)
		},
		'id-too-long'
	);
}
