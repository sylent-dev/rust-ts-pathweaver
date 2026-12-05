import { beforeAll, describe, expect, it } from 'vitest';
import uniques from '#lib/game-data/0.5.5/en/uniques.json';
import { type GameData, loadGameData } from '#lib/game-data/game-data.ts';
import { itemOnCard, optionLines } from './item-on-card.ts';

describe('the item of the card of a slot', () => {
	let gameData: GameData;
	beforeAll(async () => {
		gameData = await loadGameData();
	});

	it('is a unique with its tooltip, a unique Path of Building lacks, or a base by its item class', () => {
		const loaded = { kind: 'loaded', gameData } as const;
		expect([
			itemOnCard({ kind: 'unique', name: 'Mageblood' }, loaded),
			itemOnCard({ kind: 'unique', name: 'Grip of Kulemak' }, loaded),
			itemOnCard({ kind: 'named', name: 'Warmonger Bow' }, loaded)
		]).toEqual([
			{ kind: 'unique', itemClass: 'Belt', tooltip: uniques.Mageblood.tooltip },
			{ kind: 'unique', itemClass: uniques['Grip of Kulemak'].itemClass, tooltip: undefined },
			{ kind: 'base', itemClass: 'Bow' }
		]);
	});

	it("is a unique the game data don't know, apart from a text they can't look up", () => {
		const loaded = { kind: 'loaded', gameData } as const;
		expect([
			itemOnCard({ kind: 'unique', name: 'Ashen Covenant' }, loaded),
			itemOnCard({ kind: 'named', name: 'Any Belt' }, loaded),
			// A unique written without `unique_name` is a text of its author.
			itemOnCard({ kind: 'named', name: 'Mageblood' }, loaded),
			itemOnCard({ kind: 'unnamed' }, loaded)
		]).toEqual([
			{ kind: 'unknown-unique', gameDataVersion: gameData.version },
			{ kind: 'not-looked-up' },
			{ kind: 'not-looked-up' },
			{ kind: 'not-looked-up' }
		]);
	});

	it("is never looked up while the game data load or when they couldn't", () => {
		const mageblood = { kind: 'unique', name: 'Mageblood' } as const;
		expect([
			itemOnCard(mageblood, { kind: 'loading' }),
			itemOnCard(mageblood, { kind: 'failed' })
		]).toEqual([{ kind: 'not-looked-up' }, { kind: 'not-looked-up' }]);
	});

	it('gives an option of a unique its implicits, then its other stats, a line each', () => {
		expect(
			optionLines({ name: 'Fire', implicits: ['Grants Purity of Fire'], explicits: ['A', 'B'] })
		).toBe('Grants Purity of Fire\nA\nB');
	});
});
