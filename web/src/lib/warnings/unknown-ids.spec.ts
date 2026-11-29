import { describe, expect, it } from 'vitest';
import { loadGameData } from '#lib/game-data/game-data.ts';
import { unknownIdsOf } from './unknown-ids.ts';
import {
	BONESHATTER_ID,
	BRINK_OF_ANOTHER_FOLDER_ID,
	ROLLING_SLAM_OF_ANOTHER_FOLDER_ID,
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
			unknownGemEntries: [rollingSlamOfAnotherFolder, brinkOnRollingSlam, brinkOnBoneshatter]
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
				gemEntries: [skillGemEntry('Metadata/Items/Gems/SkillGemSpark'), ...nearMisses]
			},
			gameData
		);

		expect(unknownIds.unknownGemEntries).toEqual(nearMisses);
	});

	it('gives the id of an ascendancy the game data know not, and none for a build without one', async () => {
		const gameData = await loadGameData();
		expect([
			unknownIdsOf({ ascendancy: 'Ranger2', gemEntries: [] }, gameData),
			unknownIdsOf({ ascendancy: 'constructor', gemEntries: [] }, gameData),
			unknownIdsOf({ ascendancy: undefined, gemEntries: [] }, gameData)
		]).toEqual([
			{ unknownAscendancyId: 'Ranger2', unknownGemEntries: [] },
			{ unknownAscendancyId: 'constructor', unknownGemEntries: [] },
			{ unknownAscendancyId: undefined, unknownGemEntries: [] }
		]);
	});
});
