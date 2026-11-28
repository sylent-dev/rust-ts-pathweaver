import { describe, expect, it } from 'vitest';
import type { BuildWarnings, GemEntry, OpenedBuild } from '#lib/core.ts';
import { loadGameData } from '#lib/game-data/game-data.ts';
import { idEnd, warningsPanelContent } from './warning-lines.ts';

type WarnedBuild = Pick<OpenedBuild, 'ascendancy' | 'gemEntries' | 'warnings'>;

const NO_WARNING_OF_THE_CORE: BuildWarnings = {
	invalidIntervals: [],
	supportsOutsideTheirSkill: [],
	crowdedLevels: [],
	ignoredEntries: []
};

/** A build of a known ascendancy, of these gem entries and these warnings of the core. */
function warnedBuild(
	gemEntries: GemEntry[],
	warningsOfTheCore: Partial<BuildWarnings> = {}
): WarnedBuild {
	return {
		ascendancy: 'Witch3b',
		gemEntries,
		warnings: { ...NO_WARNING_OF_THE_CORE, ...warningsOfTheCore }
	};
}

/** The tooltip of the sticky note of an unknown id. */
const NOT_IN_GAME_DATA = 'Not in the game data of 0.5.5';

const BONESHATTER_ID = 'Metadata/Items/Gems/SkillGemBoneshatter';
const ROLLING_SLAM_OF_ANOTHER_FOLDER_ID = 'Metadata/Items/Gem/SkillGemRollingSlam';
const BRINK_OF_ANOTHER_FOLDER_ID = 'Metadata/Items/Gems/SupportGemBrink';

describe('warningsPanelContent', () => {
	it('lists the unknown gems by the end of their id, without a reason, under the version of the game data', async () => {
		const gameData = await loadGameData();
		const build = warnedBuild([
			{ id: BONESHATTER_ID, supportedSkillId: undefined, ownLevels: { first: 1, last: 100 } },
			{
				id: BRINK_OF_ANOTHER_FOLDER_ID,
				supportedSkillId: BONESHATTER_ID,
				ownLevels: { first: 1, last: 100 }
			},
			{
				id: ROLLING_SLAM_OF_ANOTHER_FOLDER_ID,
				supportedSkillId: undefined,
				ownLevels: undefined
			}
		]);

		expect(warningsPanelContent(build, { kind: 'loaded', gameData })).toEqual({
			isPanelDrawn: true,
			warningCount: 2,
			partsWithWarnings: [
				{
					part: 'gems',
					lines: [
						{
							name: 'SupportGemBrink',
							wholeIdOfName: BRINK_OF_ANOTHER_FOLDER_ID,
							isNameCut: false,
							// The skill it supports, known, by the name of the game.
							whatCarriesIt: { before: 'on ', strangerName: 'Boneshatter', after: '' },
							levelsOrCountWords: '1–100',
							reason: undefined,
							markTooltip: NOT_IN_GAME_DATA
						},
						{
							name: 'SkillGemRollingSlam',
							wholeIdOfName: ROLLING_SLAM_OF_ANOTHER_FOLDER_ID,
							isNameCut: false,
							whatCarriesIt: undefined,
							levelsOrCountWords: undefined,
							reason: undefined,
							markTooltip: NOT_IN_GAME_DATA
						}
					]
				}
			],
			intro:
				'Not in the game data of 0.5.5: a file made for another version of the game is the usual cause. The rest of the build shows as usual.',
			someLineHasAReason: false
		});
	});

	it('lists every kind of warning in the order of the parts, each with its reason', async () => {
		const gameData = await loadGameData();
		const build: WarnedBuild = {
			ascendancy: 'Ranger2',
			gemEntries: [],
			warnings: {
				invalidIntervals: [
					{
						entry: { kind: 'passive', id: 'dexterity46' },
						interval: { kind: 'level', level: 130 }
					},
					{
						entry: {
							kind: 'support',
							id: 'Metadata/Items/Gems/SupportGemClarity',
							skill: BONESHATTER_ID
						},
						interval: { kind: 'levels', firstNumbers: [50, 10], isCut: false }
					},
					{
						entry: {
							kind: 'hint',
							hint: { slot: 'Gloves', item: { kind: 'unique', name: "Doryani's Fist" } }
						},
						interval: { kind: 'levels', firstNumbers: [1, 20, 40], isCut: true }
					},
					{
						entry: { kind: 'hint', hint: { slot: 'Ring1', item: { kind: 'unnamed' } } },
						interval: { kind: 'levels', firstNumbers: [], isCut: false }
					}
				],
				supportsOutsideTheirSkill: [
					{
						id: 'Metadata/Items/Gems/SupportGemClarity',
						skill: BONESHATTER_ID,
						supportLevels: { first: 60, last: 80 },
						skillLevels: { first: 1, last: 40 }
					}
				],
				crowdedLevels: [{ level: 2, changes: 1200 }],
				ignoredEntries: [
					{
						idStart: 'SkillGemAAAA',
						idLengthInBytes: 512_000,
						entryKind: { kind: 'skill', supportCount: 600 }
					},
					{
						idStart: 'SupportGemAAAA',
						idLengthInBytes: 201,
						entryKind: { kind: 'support', skill: BONESHATTER_ID }
					},
					{ idStart: 'dexterityAAAA', idLengthInBytes: 2048, entryKind: { kind: 'passive' } },
					{ idStart: 'WeaponAAAA', idLengthInBytes: 300, entryKind: { kind: 'slot' } },
					{
						idStart: 'Doryani',
						idLengthInBytes: 300,
						entryKind: { kind: 'unique', slot: 'Gloves' }
					}
				]
			}
		};

		const panelContent = warningsPanelContent(build, { kind: 'loaded', gameData });

		const unreadable = {
			words: 'unreadable',
			consequence: "Applies at no level: its levels can't be read."
		};
		const outsideItsSkill = {
			words: 'outside its skill',
			consequence: 'Applies at no level: its levels never meet those of its skill.'
		};
		const overAThousand = {
			words: 'over 1,000',
			consequence:
				'No player changes this much at one level: the file may be broken. The window of the level lists its first 200 changes.'
		};
		const idTooLong = {
			words: 'id too long',
			consequence:
				'An id of more than 200 bytes, which nothing in the game has: Pathweaver ignores its entry. The file downloaded keeps it.'
		};
		expect(panelContent.partsWithWarnings).toEqual([
			{
				part: 'ascendancy',
				lines: [
					{
						name: 'Ranger2',
						wholeIdOfName: undefined,
						isNameCut: false,
						whatCarriesIt: undefined,
						levelsOrCountWords: undefined,
						reason: undefined,
						markTooltip: NOT_IN_GAME_DATA
					}
				]
			},
			{
				part: 'levels',
				lines: [
					{
						name: 'dexterity46',
						wholeIdOfName: undefined,
						isNameCut: false,
						whatCarriesIt: undefined,
						levelsOrCountWords: '130',
						reason: unreadable,
						markTooltip: unreadable.consequence
					},
					{
						name: 'Clarity I',
						wholeIdOfName: 'Metadata/Items/Gems/SupportGemClarity',
						isNameCut: false,
						whatCarriesIt: { before: 'on ', strangerName: 'Boneshatter', after: '' },
						levelsOrCountWords: '[50, 10]',
						reason: unreadable,
						markTooltip: unreadable.consequence
					},
					{
						name: "Doryani's Fist",
						wholeIdOfName: undefined,
						isNameCut: false,
						whatCarriesIt: { before: 'on ', strangerName: 'Gloves', after: '' },
						levelsOrCountWords: '[1, 20, 40, …]',
						reason: unreadable,
						markTooltip: unreadable.consequence
					},
					{
						name: 'Ring1',
						wholeIdOfName: undefined,
						isNameCut: false,
						whatCarriesIt: undefined,
						levelsOrCountWords: '[]',
						reason: unreadable,
						markTooltip: unreadable.consequence
					},
					{
						name: 'Clarity I',
						wholeIdOfName: 'Metadata/Items/Gems/SupportGemClarity',
						isNameCut: false,
						whatCarriesIt: { before: 'on ', strangerName: 'Boneshatter', after: ' at 1–40' },
						levelsOrCountWords: '60–80',
						reason: outsideItsSkill,
						markTooltip: outsideItsSkill.consequence
					}
				]
			},
			{
				part: 'changes',
				lines: [
					{
						name: 'Level 2',
						wholeIdOfName: undefined,
						isNameCut: false,
						whatCarriesIt: undefined,
						levelsOrCountWords: '1,200 changes',
						reason: overAThousand,
						markTooltip: overAThousand.consequence
					}
				]
			},
			{
				part: 'ignored',
				lines: [
					{
						name: 'SkillGemAAAA',
						wholeIdOfName: undefined,
						isNameCut: true,
						whatItIs: { before: 'a skill, 600 supports', strangerName: undefined, after: '' },
						levelsOrCountWords: '500 KB',
						reason: idTooLong,
						markTooltip: idTooLong.consequence
					},
					{
						name: 'SupportGemAAAA',
						wholeIdOfName: undefined,
						isNameCut: true,
						whatItIs: { before: 'a support on ', strangerName: 'Boneshatter', after: '' },
						levelsOrCountWords: '201 bytes',
						reason: idTooLong,
						markTooltip: idTooLong.consequence
					},
					{
						name: 'dexterityAAAA',
						wholeIdOfName: undefined,
						isNameCut: true,
						whatItIs: { before: 'a passive', strangerName: undefined, after: '' },
						levelsOrCountWords: '2 KB',
						reason: idTooLong,
						markTooltip: idTooLong.consequence
					},
					{
						name: 'WeaponAAAA',
						wholeIdOfName: undefined,
						isNameCut: true,
						whatItIs: { before: 'a slot', strangerName: undefined, after: '' },
						levelsOrCountWords: '300 bytes',
						reason: idTooLong,
						markTooltip: idTooLong.consequence
					},
					{
						name: 'Doryani',
						wholeIdOfName: undefined,
						isNameCut: true,
						whatItIs: { before: 'a unique on ', strangerName: 'Gloves', after: '' },
						levelsOrCountWords: '300 bytes',
						reason: idTooLong,
						markTooltip: idTooLong.consequence
					}
				]
			}
		]);
		expect(panelContent.warningCount).toBe(12);
		expect(panelContent.someLineHasAReason).toBe(true);
		expect(panelContent.intro).toBe(
			"The ids without a reason aren't in the game data of 0.5.5: a file made for another version of the game is the usual cause. The rest of the build shows as usual."
		);
	});

	it('says only that the rest of the build shows as usual without an unknown id', async () => {
		const build = warnedBuild([], { crowdedLevels: [{ level: 2, changes: 1001 }] });

		const panelContent = warningsPanelContent(build, {
			kind: 'loaded',
			gameData: await loadGameData()
		});

		expect(panelContent.intro).toBe('The rest of the build shows as usual.');
		expect(panelContent.warningCount).toBe(1);
	});

	it('lists no id as unknown while the game data are not there, and names the gems by the end of their id', () => {
		const build: WarnedBuild = {
			...warnedBuild([
				{ id: BRINK_OF_ANOTHER_FOLDER_ID, supportedSkillId: BONESHATTER_ID, ownLevels: undefined }
			]),
			ascendancy: 'Ranger2',
			warnings: {
				...NO_WARNING_OF_THE_CORE,
				invalidIntervals: [
					{ entry: { kind: 'skill', id: BONESHATTER_ID }, interval: { kind: 'level', level: 130 } }
				]
			}
		};

		const panelContent = warningsPanelContent(build, { kind: 'loading' });

		expect(panelContent.partsWithWarnings.map(({ part }) => part)).toEqual(['levels']);
		expect(panelContent.partsWithWarnings[0]?.lines[0]?.name).toBe('SkillGemBoneshatter');
		expect([panelContent.isPanelDrawn, panelContent.intro]).toEqual([
			true,
			'The rest of the build shows as usual.'
		]);
	});

	it('gives no line for a build without a warning', async () => {
		const panelContent = warningsPanelContent(warnedBuild([]), {
			kind: 'loaded',
			gameData: await loadGameData()
		});
		expect([
			panelContent.isPanelDrawn,
			panelContent.warningCount,
			panelContent.partsWithWarnings
		]).toEqual([false, 0, []]);
	});

	it('draws the panel when the game data could not load, saying the ids were not checked', () => {
		const unknownSkill = {
			id: ROLLING_SLAM_OF_ANOTHER_FOLDER_ID,
			supportedSkillId: undefined,
			ownLevels: undefined
		};

		const panelContent = warningsPanelContent(warnedBuild([unknownSkill]), { kind: 'failed' });

		expect([panelContent.isPanelDrawn, panelContent.warningCount, panelContent.intro]).toEqual([
			true,
			0,
			"The game data couldn't load: the ids they don't know aren't listed."
		]);
	});
});

describe('idEnd', () => {
	it('gives what follows the last « / » of an id, or the whole id when nothing does', () => {
		expect([idEnd(BONESHATTER_ID), idEnd('dexterity46'), idEnd('Metadata/'), idEnd('')]).toEqual([
			'SkillGemBoneshatter',
			'dexterity46',
			'Metadata/',
			''
		]);
	});
});
