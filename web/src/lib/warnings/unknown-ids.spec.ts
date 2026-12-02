import { describe, expect, it } from 'vitest';
import { loadGameData } from '#lib/game-data/game-data.ts';
import { unknownIdsOf } from './unknown-ids.ts';
import {
	BONESHATTER_ID,
	BRINK_OF_ANOTHER_FOLDER_ID,
	ROLLING_SLAM_OF_ANOTHER_FOLDER_ID,
	hintEntry,
	skillGemEntry,
	supportGemEntry
} from './warned-build.test-helper.ts';

describe('unknownIdsOf', () => {
	it('gives the gem entries the game data know not, one per entry, in the order of the file', async () => {
		const gameData = await loadGameData();
		const rollingSlamOfAnotherFolder = skillGemEntry(ROLLING_SLAM_OF_ANOTHER_FOLDER_ID);
		const brinkOnRollingSlam = supportGemEntry(
			BRINK_OF_ANOTHER_FOLDER_ID,
			rollingSlamOfAnotherFolder.id
		);
		const boneshatter = skillGemEntry(BONESHATTER_ID);
		const brinkOnBoneshatter = supportGemEntry(BRINK_OF_ANOTHER_FOLDER_ID, boneshatter.id);
		const knownBrink = supportGemEntry('Metadata/Items/Gem/SupportGemBrink', boneshatter.id);

		const unknownIds = unknownIdsOf(
			{
				ascendancy: 'Witch3b',
				hintEntries: [],
				gemEntries: [
					rollingSlamOfAnotherFolder,
					brinkOnRollingSlam,
					boneshatter,
					brinkOnBoneshatter,
					knownBrink
				]
			},
			gameData
		);

		// Ids are compared exactly: `Gem/` and `Gems/` are two folders of the game.
		expect(unknownIds).toEqual({
			unknownAscendancyId: undefined,
			unknownGemEntries: [rollingSlamOfAnotherFolder, brinkOnRollingSlam, brinkOnBoneshatter],
			unknownUniqueEntries: [],
			unknownSlotEntries: []
		});
	});

	it('compares the ids exactly: another case, a space at the end or a name every object has is unknown', async () => {
		const gameData = await loadGameData();
		const nearMisses = [
			skillGemEntry('metadata/items/gems/skillgemspark'),
			skillGemEntry('Metadata/Items/Gems/SkillGemSpark '),
			skillGemEntry('constructor')
		];

		const unknownIds = unknownIdsOf(
			{
				ascendancy: undefined,
				hintEntries: [],
				gemEntries: [skillGemEntry('Metadata/Items/Gems/SkillGemSpark'), ...nearMisses]
			},
			gameData
		);

		expect(unknownIds.unknownGemEntries).toEqual(nearMisses);
	});

	it('gives the id of an ascendancy the game data know not, and none for a build without one', async () => {
		const gameData = await loadGameData();
		expect([
			unknownIdsOf({ ascendancy: 'Ranger2', gemEntries: [], hintEntries: [] }, gameData),
			unknownIdsOf({ ascendancy: 'constructor', gemEntries: [], hintEntries: [] }, gameData),
			unknownIdsOf({ ascendancy: undefined, gemEntries: [], hintEntries: [] }, gameData)
		]).toEqual([
			{
				unknownAscendancyId: 'Ranger2',
				unknownGemEntries: [],
				unknownUniqueEntries: [],
				unknownSlotEntries: []
			},
			{
				unknownAscendancyId: 'constructor',
				unknownGemEntries: [],
				unknownUniqueEntries: [],
				unknownSlotEntries: []
			},
			{
				unknownAscendancyId: undefined,
				unknownGemEntries: [],
				unknownUniqueEntries: [],
				unknownSlotEntries: []
			}
		]);
	});

	it('gives the uniques the game data know not and the slots the game has not, one per entry', async () => {
		const gameData = await loadGameData();
		const knownUnique = hintEntry('Ring1', { kind: 'unique', name: "Kalandra's Touch" });
		const unknownUnique = hintEntry(
			'Ring2',
			{ kind: 'unique', name: 'Ring of the Old Ones' },
			{
				first: 20,
				last: 40
			}
		);
		// A base and a free text are never unknown: the drawing writes a free text as words.
		const base = hintEntry('Belt1', { kind: 'named', name: 'Heavy Belt' });
		const freeText = hintEntry('Belt1', { kind: 'named', name: 'Any Belt' });
		// A unique written in another case is unknown, as an id.
		const uniqueInAnotherCase = hintEntry('Ring1', { kind: 'unique', name: "kalandra's touch" });
		const unknownSlot = { ...hintEntry('Ring3', { kind: 'unnamed' }), isSlotKnown: false };

		const unknownIds = unknownIdsOf(
			{
				ascendancy: undefined,
				gemEntries: [],
				hintEntries: [knownUnique, unknownUnique, base, freeText, uniqueInAnotherCase, unknownSlot]
			},
			gameData
		);

		expect([unknownIds.unknownUniqueEntries, unknownIds.unknownSlotEntries]).toEqual([
			[
				{ uniqueName: 'Ring of the Old Ones', slot: 'Ring2', ownLevels: { first: 20, last: 40 } },
				{ uniqueName: "kalandra's touch", slot: 'Ring1', ownLevels: { first: 1, last: 100 } }
			],
			[unknownSlot]
		]);
	});
});
