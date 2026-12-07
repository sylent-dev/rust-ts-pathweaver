import { describe, expect, it } from 'vitest';
import { loadGameData } from '#lib/game-data/game-data.ts';
import { keptInTests } from '#lib/page/opened-build.test-helper.ts';
import { type WarnedBuild, warningsPanelContent } from './warning-lines.ts';
import {
	BONESHATTER_ID,
	BRINK_OF_ANOTHER_FOLDER_ID,
	ROLLING_SLAM_OF_ANOTHER_FOLDER_ID,
	skillGemEntry,
	hintEntry,
	supportGemEntry,
	warnedBuild
} from './warned-build.test-helper.ts';

/** What the sticky note of an unknown id explains. */
const NOT_IN_GAME_DATA = 'Not in the game data of 0.5.5';

describe('warningsPanelContent', () => {
	it('lists the unknown gems by the end of their id, without a reason, under the version of the game data', async () => {
		const gameData = await loadGameData();
		const build = warnedBuild([
			skillGemEntry(BONESHATTER_ID),
			supportGemEntry(BRINK_OF_ANOTHER_FOLDER_ID, BONESHATTER_ID),
			skillGemEntry(ROLLING_SLAM_OF_ANOTHER_FOLDER_ID, 'invalidInterval')
		]);

		expect(warningsPanelContent(build, { kind: 'loaded', gameData })).toEqual({
			isPanelDrawn: true,
			warningCount: 2,
			partsWithWarnings: [
				{
					part: 'gems',
					lines: [
						{
							kind: 'named',
							name: 'SupportGemBrink',
							wholeIdOfName: BRINK_OF_ANOTHER_FOLDER_ID,
							// The skill it supports, known, by the name of the game.
							whatCarriesIt: { before: 'on ', nameFromBuildOrGame: 'Boneshatter', after: '' },
							levelsOrCountWords: '1–100',
							reason: undefined,
							markExplanation: NOT_IN_GAME_DATA
						},
						{
							kind: 'named',
							name: 'SkillGemRollingSlam',
							wholeIdOfName: ROLLING_SLAM_OF_ANOTHER_FOLDER_ID,
							whatCarriesIt: undefined,
							levelsOrCountWords: undefined,
							reason: undefined,
							markExplanation: NOT_IN_GAME_DATA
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
			kept: keptInTests({
				passivesNotDrawn: () => ({
					passives: [
						{
							id: 'not_a_real_passive_123',
							ownLevels: { first: 41, last: 100 },
							reason: { kind: 'unknown' }
						},
						{
							id: 'AscendancyRanger3Notable2',
							ownLevels: { first: 1, last: 100 },
							reason: { kind: 'ofAnotherAscendancy', ascendancy: 'Ranger3' }
						}
					]
				})
			}),
			gemEntries: [skillGemEntry(ROLLING_SLAM_OF_ANOTHER_FOLDER_ID, { first: 1, last: 21 })],
			hintEntries: [
				hintEntry('Ring1', { kind: 'unique', name: "Kalandra's Touch" }),
				hintEntry(
					'Ring2',
					{ kind: 'unique', name: 'Ring of the Old Ones' },
					{ first: 20, last: 40 }
				),
				{ ...hintEntry('Ring3', { kind: 'named', name: 'Any Ring' }), isSlotKnown: false }
			],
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
				crowdedLevels: [{ level: 2, changeCount: 1200 }],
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
		const crowdedLevel = {
			words: 'over 1,000',
			consequence:
				'No player changes this much at one level: the file may be broken. The window of the level lists its first 200 changes.'
		};
		const otherAscendancy = {
			words: 'other ascendancy',
			consequence:
				"Not offered to the ascendancy of the build: the tree doesn't draw it, nor count it in the points spent. The window of « N changes » still lists it."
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
						kind: 'named',
						name: 'Ranger2',
						// Its whole id even when the name is all of it: a long one is cut in the line.
						wholeIdOfName: 'Ranger2',
						whatCarriesIt: undefined,
						levelsOrCountWords: undefined,
						reason: undefined,
						markExplanation: NOT_IN_GAME_DATA
					}
				]
			},
			{
				part: 'passives',
				lines: [
					{
						kind: 'named',
						name: 'not_a_real_passive_123',
						wholeIdOfName: 'not_a_real_passive_123',
						whatCarriesIt: undefined,
						levelsOrCountWords: '41–100',
						reason: undefined,
						markExplanation: NOT_IN_GAME_DATA
					},
					{
						kind: 'named',
						// As the game names it, of the ascendancy the game offers it to.
						name: 'Relentless Pursuit',
						wholeIdOfName: 'AscendancyRanger3Notable2',
						whatCarriesIt: { before: 'of the ', nameFromBuildOrGame: 'Pathfinder', after: '' },
						levelsOrCountWords: '1–100',
						reason: otherAscendancy,
						markExplanation: otherAscendancy.consequence
					}
				]
			},
			{
				part: 'gems',
				lines: [
					{
						kind: 'named',
						name: 'SkillGemRollingSlam',
						wholeIdOfName: ROLLING_SLAM_OF_ANOTHER_FOLDER_ID,
						whatCarriesIt: undefined,
						levelsOrCountWords: '1–21',
						reason: undefined,
						markExplanation: NOT_IN_GAME_DATA
					}
				]
			},
			{
				part: 'uniques',
				lines: [
					{
						kind: 'named',
						// A name, not a path: named whole.
						name: 'Ring of the Old Ones',
						wholeIdOfName: 'Ring of the Old Ones',
						whatCarriesIt: { before: 'on ', nameFromBuildOrGame: 'Ring2', after: '' },
						levelsOrCountWords: '20–40',
						reason: undefined,
						markExplanation: NOT_IN_GAME_DATA
					}
				]
			},
			{
				part: 'slots',
				lines: [
					{
						kind: 'named',
						name: 'Ring3',
						wholeIdOfName: 'Ring3',
						whatCarriesIt: undefined,
						levelsOrCountWords: '1–100',
						reason: undefined,
						markExplanation: NOT_IN_GAME_DATA
					}
				]
			},
			{
				part: 'levels',
				lines: [
					{
						kind: 'named',
						name: 'dexterity46',
						wholeIdOfName: 'dexterity46',
						whatCarriesIt: undefined,
						levelsOrCountWords: '130',
						reason: unreadable,
						markExplanation: unreadable.consequence
					},
					{
						kind: 'named',
						name: 'Clarity I',
						wholeIdOfName: 'Metadata/Items/Gems/SupportGemClarity',
						whatCarriesIt: { before: 'on ', nameFromBuildOrGame: 'Boneshatter', after: '' },
						levelsOrCountWords: '[50, 10]',
						reason: unreadable,
						markExplanation: unreadable.consequence
					},
					{
						kind: 'named',
						name: "Doryani's Fist",
						wholeIdOfName: "Doryani's Fist",
						whatCarriesIt: { before: 'on ', nameFromBuildOrGame: 'Gloves', after: '' },
						levelsOrCountWords: '[1, 20, 40, …]',
						reason: unreadable,
						markExplanation: unreadable.consequence
					},
					{
						kind: 'named',
						name: 'Ring1',
						wholeIdOfName: 'Ring1',
						whatCarriesIt: undefined,
						levelsOrCountWords: '[]',
						reason: unreadable,
						markExplanation: unreadable.consequence
					},
					{
						kind: 'named',
						name: 'Clarity I',
						wholeIdOfName: 'Metadata/Items/Gems/SupportGemClarity',
						whatCarriesIt: { before: 'on ', nameFromBuildOrGame: 'Boneshatter', after: ' at 1–40' },
						levelsOrCountWords: '60–80',
						reason: outsideItsSkill,
						markExplanation: outsideItsSkill.consequence
					}
				]
			},
			{
				part: 'changes',
				lines: [
					{
						kind: 'named',
						name: 'Level 2',
						wholeIdOfName: undefined,
						whatCarriesIt: undefined,
						levelsOrCountWords: '1,200 changes',
						reason: crowdedLevel,
						markExplanation: crowdedLevel.consequence
					}
				]
			},
			{
				part: 'ignored',
				lines: [
					{
						kind: 'ignoredEntry',
						idStart: 'SkillGemAAAA',
						whatItIs: {
							before: 'a skill, 600 supports',
							nameFromBuildOrGame: undefined,
							after: ''
						},
						idLengthWords: '500 KB',
						reason: idTooLong,
						markExplanation: idTooLong.consequence
					},
					{
						kind: 'ignoredEntry',
						idStart: 'SupportGemAAAA',
						whatItIs: { before: 'a support on ', nameFromBuildOrGame: 'Boneshatter', after: '' },
						idLengthWords: '201 bytes',
						reason: idTooLong,
						markExplanation: idTooLong.consequence
					},
					{
						kind: 'ignoredEntry',
						idStart: 'dexterityAAAA',
						whatItIs: { before: 'a passive', nameFromBuildOrGame: undefined, after: '' },
						idLengthWords: '2 KB',
						reason: idTooLong,
						markExplanation: idTooLong.consequence
					},
					{
						kind: 'ignoredEntry',
						idStart: 'WeaponAAAA',
						whatItIs: { before: 'a slot', nameFromBuildOrGame: undefined, after: '' },
						idLengthWords: '300 bytes',
						reason: idTooLong,
						markExplanation: idTooLong.consequence
					},
					{
						kind: 'ignoredEntry',
						idStart: 'Doryani',
						whatItIs: { before: 'a unique on ', nameFromBuildOrGame: 'Gloves', after: '' },
						idLengthWords: '300 bytes',
						reason: idTooLong,
						markExplanation: idTooLong.consequence
					}
				]
			}
		]);
		expect(panelContent.warningCount).toBe(17);
		expect(panelContent.someLineHasAReason).toBe(true);
		expect(panelContent.intro).toBe(
			"The ids without a reason aren't in the game data of 0.5.5: a file made for another version of the game is the usual cause. The rest of the build shows as usual."
		);
	});

	it('says only that the rest of the build shows as usual without an unknown id', async () => {
		const build = warnedBuild([], { crowdedLevels: [{ level: 2, changeCount: 1001 }] });

		const panelContent = warningsPanelContent(build, {
			kind: 'loaded',
			gameData: await loadGameData()
		});

		expect(panelContent.intro).toBe('The rest of the build shows as usual.');
		expect(panelContent.warningCount).toBe(1);
	});

	it('speaks of the unknown ids, without the column of the reasons, for a build whose one warning is an unknown passive', async () => {
		const build: WarnedBuild = {
			...warnedBuild([]),
			kept: keptInTests({
				passivesNotDrawn: () => ({
					passives: [
						{
							id: 'not_a_real_passive_123',
							ownLevels: { first: 41, last: 100 },
							reason: { kind: 'unknown' }
						}
					]
				})
			})
		};

		const panelContent = warningsPanelContent(build, {
			kind: 'loaded',
			gameData: await loadGameData()
		});

		expect([panelContent.someLineHasAReason, panelContent.intro]).toEqual([
			false,
			'Not in the game data of 0.5.5: a file made for another version of the game is the usual cause. The rest of the build shows as usual.'
		]);
	});

	it('draws the column of the reasons, without a word of unknown ids, for a build whose one warning is a passive of another ascendancy', async () => {
		const build: WarnedBuild = {
			...warnedBuild([]),
			kept: keptInTests({
				passivesNotDrawn: () => ({
					passives: [
						{
							id: 'AscendancyRanger3Notable2',
							ownLevels: { first: 1, last: 100 },
							reason: { kind: 'ofAnotherAscendancy', ascendancy: 'Ranger3' }
						}
					]
				})
			})
		};

		const panelContent = warningsPanelContent(build, {
			kind: 'loaded',
			gameData: await loadGameData()
		});

		expect([panelContent.someLineHasAReason, panelContent.intro]).toEqual([
			true,
			'The rest of the build shows as usual.'
		]);
	});

	it('lists no id as unknown while the game data are not there, and names the gems by the end of their id', () => {
		const build: WarnedBuild = {
			...warnedBuild(
				[supportGemEntry(BRINK_OF_ANOTHER_FOLDER_ID, BONESHATTER_ID, 'invalidInterval')],
				{
					invalidIntervals: [
						{
							entry: { kind: 'skill', id: BONESHATTER_ID },
							interval: { kind: 'level', level: 130 }
						}
					]
				}
			),
			ascendancy: 'Ranger2'
		};

		const panelContent = warningsPanelContent(build, { kind: 'loading' });

		expect(panelContent.partsWithWarnings.map(({ part }) => part)).toEqual(['levels']);
		expect(panelContent.partsWithWarnings[0]?.lines[0]).toMatchObject({
			name: 'SkillGemBoneshatter'
		});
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
		const unknownSkill = skillGemEntry(ROLLING_SLAM_OF_ANOTHER_FOLDER_ID);

		const panelContent = warningsPanelContent(warnedBuild([unknownSkill]), { kind: 'failed' });

		expect([panelContent.isPanelDrawn, panelContent.warningCount, panelContent.intro]).toEqual([
			true,
			0,
			"The game data couldn't load: the ids they don't know aren't listed."
		]);
	});
});
