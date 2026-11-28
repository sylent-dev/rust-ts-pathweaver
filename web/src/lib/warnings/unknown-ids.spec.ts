import { describe, expect, it } from 'vitest';
import type { GemEntry } from '#lib/core.ts';
import { loadGameData } from '#lib/game-data/game-data.ts';
import { unknownIdsOf } from './unknown-ids.ts';

/** A gem entry of a skill, from level 1 to 100. */
function skillEntry(id: string): GemEntry {
	return { id, supportedSkillId: undefined, ownLevels: { first: 1, last: 100 } };
}

/** A gem entry of a support on this skill, from level 1 to 100. */
function supportEntry(id: string, supportedSkillId: string): GemEntry {
	return { id, supportedSkillId, ownLevels: { first: 1, last: 100 } };
}

describe('unknownIdsOf', () => {
	it('gives the gem entries the game data know not, one per entry, in the order of the file', async () => {
		const gameData = await loadGameData();
		const rollingSlamOfAnotherFolder = skillEntry('Metadata/Items/Gem/SkillGemRollingSlam');
		const brinkOnRollingSlam = supportEntry(
			'Metadata/Items/Gems/SupportGemBrink',
			rollingSlamOfAnotherFolder.id
		);
		const boneshatter = skillEntry('Metadata/Items/Gems/SkillGemBoneshatter');
		const brinkOnBoneshatter = supportEntry('Metadata/Items/Gems/SupportGemBrink', boneshatter.id);
		const knownBrink = supportEntry('Metadata/Items/Gem/SupportGemBrink', boneshatter.id);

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
			skillEntry('metadata/items/gems/skillgemspark'),
			skillEntry('Metadata/Items/Gems/SkillGemSpark '),
			skillEntry('constructor')
		];

		const unknownIds = unknownIdsOf(
			{
				ascendancy: undefined,
				gemEntries: [skillEntry('Metadata/Items/Gems/SkillGemSpark'), ...nearMisses]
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
