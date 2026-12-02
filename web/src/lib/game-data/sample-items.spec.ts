// The items the hints of the sample build of the website name (`static/sample.build`), looked up
// in the game data of the page through the core: the test to run again at each new version of the
// game data (the `update-game-data` skill), which may rename an item the sample names.

import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { type GameData, loadGameData } from './game-data.ts';
import { hintedItemsOf, loadCoreInNode, nameOf } from './hinted-items.test-helper.ts';

const sample = readFileSync(new URL('../../../static/sample.build', import.meta.url));

describe('the sample build', () => {
	let data: GameData;
	beforeAll(async () => {
		loadCoreInNode();
		data = await loadGameData();
	});

	it('names items of the game data in every hint but its two free texts', () => {
		const unknown = hintedItemsOf(sample, data.charms).filter(
			(item) => data.item(item) === undefined
		);
		expect(unknown.map(nameOf)).toEqual(['Any bow', 'Any evasion body armour']);
	});

	it('names uniques that each have their tooltip', () => {
		const uniques = hintedItemsOf(sample, data.charms).filter((item) => item.kind === 'unique');
		const withoutTooltip = uniques.filter((item) => {
			const found = data.item(item);
			return found?.foundIn !== 'uniques' || found.unique.tooltip === undefined;
		});
		expect(uniques.length).toBeGreaterThan(0);
		expect(withoutTooltip.map(nameOf)).toEqual([]);
	});
});
