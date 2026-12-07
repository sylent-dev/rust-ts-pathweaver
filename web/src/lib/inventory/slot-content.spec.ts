import { beforeAll, describe, expect, it } from 'vitest';
import { GAME_VERSION, itemImageFolder } from '#lib/game-data/format.ts';
import { type GameData, loadGameData } from '#lib/game-data/game-data.ts';
import { slotContent } from './slot-content.ts';

describe('what a slot holds', () => {
	let gameData: GameData;
	beforeAll(async () => {
		gameData = await loadGameData();
	});

	it('is the image of an item of the game, a unique or a base, by its name', () => {
		const loaded = { kind: 'loaded', gameData } as const;
		expect([
			slotContent({ kind: 'unique', name: 'Widowhail' }, loaded),
			slotContent({ kind: 'named', name: 'Warmonger Bow' }, loaded)
		]).toEqual([
			{
				kind: 'image',
				address: `/${itemImageFolder(GAME_VERSION)}/weapons-twohandweapons-bows-uniques-widowhail.webp`,
				name: 'Widowhail'
			},
			{
				kind: 'image',
				address: gameData.itemImage({ kind: 'named', name: 'Warmonger Bow' }),
				name: 'Warmonger Bow'
			}
		]);
	});

	it('is the words of a text that names no item, none for a hint without text', () => {
		const loaded = { kind: 'loaded', gameData } as const;
		expect([
			slotContent({ kind: 'named', name: 'Any Belt' }, loaded),
			// A unique written without `unique_name` is a text of its author.
			slotContent({ kind: 'named', name: 'Widowhail' }, loaded),
			slotContent({ kind: 'unnamed' }, loaded)
		]).toEqual([
			{ kind: 'free-text', words: 'Any Belt' },
			{ kind: 'free-text', words: 'Widowhail' },
			{ kind: 'free-text', words: undefined }
		]);
	});

	it("is a unique the game data don't know, by its name", () => {
		expect(
			slotContent({ kind: 'unique', name: 'Widowhail of 0.6' }, { kind: 'loaded', gameData })
		).toEqual({ kind: 'unknown', name: 'Widowhail of 0.6', gameDataVersion: gameData.version });
	});

	it("is nothing while the game data load, and every name as its words once they couldn't", () => {
		expect([
			slotContent({ kind: 'unique', name: 'Widowhail' }, { kind: 'loading' }),
			slotContent({ kind: 'unique', name: 'Widowhail' }, { kind: 'failed' }),
			slotContent({ kind: 'unique', name: 'Widowhail of 0.6' }, { kind: 'failed' })
		]).toEqual([
			undefined,
			{ kind: 'free-text', words: 'Widowhail' },
			{ kind: 'free-text', words: 'Widowhail of 0.6' }
		]);
	});
});
