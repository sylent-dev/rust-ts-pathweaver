import { beforeAll, describe, expect, it } from 'vitest';
import { entryOf, uniques } from '#lib/game-data/committed-tables.test-helper.ts';
import { type GameData, loadGameData } from '#lib/game-data/game-data.ts';
import type { GameDataState } from '#lib/page/game-data.svelte.ts';
import type { HintedItem, ShownCellHint } from '#lib/core.ts';
import {
	hasItemStats,
	hintHead,
	type ItemOnCard,
	itemKindWords,
	itemOnCard,
	optionLines
} from './item-on-card.ts';

const magebloodUnique = entryOf(uniques, 'Mageblood');
const gripOfKulemakUnique = entryOf(uniques, 'Grip of Kulemak');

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
			{ kind: 'unique', itemClass: 'Belt', tooltip: magebloodUnique.tooltip },
			{ kind: 'unique', itemClass: gripOfKulemakUnique.itemClass, tooltip: undefined },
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

	it('says the kind of a unique and its base, a base by its class, else the words of its slot', () => {
		const loaded = { kind: 'loaded', gameData } as const;
		const kindOf = (item: Parameters<typeof itemOnCard>[0]) =>
			itemKindWords(itemOnCard(item, loaded), 'Ring · left');
		expect([
			kindOf({ kind: 'unique', name: 'Mageblood' }),
			kindOf({ kind: 'unique', name: 'Grip of Kulemak' }),
			kindOf({ kind: 'named', name: 'Warmonger Bow' }),
			kindOf({ kind: 'unique', name: 'Ashen Covenant' }),
			kindOf({ kind: 'named', name: 'Any Ring' })
		]).toEqual([
			`Unique belt · ${magebloodUnique.tooltip?.base}`,
			`Unique ${gripOfKulemakUnique.itemClass.toLowerCase()}`,
			'Bow',
			'Ring · left',
			'Ring · left'
		]);
	});

	it('has stats to say for a unique, known or not, never for a base or a text', () => {
		const items: ItemOnCard[] = [
			{ kind: 'unique', itemClass: 'Belt', tooltip: undefined },
			{ kind: 'unknown-unique', gameDataVersion: '0.5.5' },
			{ kind: 'base', itemClass: 'Bow' },
			{ kind: 'not-looked-up' }
		];
		expect(items.map(hasItemStats)).toEqual([true, true, false, false]);
	});

	it('heads a hint with the name of its item, its kind, its levels, a unique in gold as the hint says it', () => {
		const loaded = { kind: 'loaded', gameData } as const;
		const hintOf = (item: HintedItem): ShownCellHint => ({
			onSlot: { slot: 'Belt1', item },
			noteUnderItem: undefined,
			held: { since: { kind: 'comesAtLevel' }, until: undefined }
		});
		const mageblood: HintedItem = { kind: 'unique', name: 'Mageblood' };
		const headOf = (item: HintedItem, gameDataState: GameDataState = loaded) => {
			const { name, isNamedInGold, kind, levels } = hintHead(
				hintOf(item),
				'Belt',
				72,
				gameDataState
			);
			return [name, isNamedInGold, kind, levels];
		};
		expect([
			headOf(mageblood),
			// A unique the game data don't know, or while they load: in gold all the same.
			headOf({ kind: 'unique', name: 'Ashen Covenant' }),
			headOf(mageblood, { kind: 'loading' }),
			// A unique written without `unique_name` is a text of its author.
			headOf({ kind: 'named', name: 'Mageblood' }),
			headOf({ kind: 'unnamed' })
		]).toEqual([
			['Mageblood', true, `Unique belt · ${magebloodUnique.tooltip?.base}`, 'New at level 72'],
			['Ashen Covenant', true, 'Belt', 'New at level 72'],
			['Mageblood', true, 'Belt', 'New at level 72'],
			['Mageblood', false, 'Belt', 'New at level 72'],
			['A hint without text', false, 'Belt', 'New at level 72']
		]);
		expect(hintHead(hintOf(mageblood), 'Belt', 72, loaded).namedItem).toEqual(
			itemOnCard(mageblood, loaded)
		);
	});

	it('gives an option of a unique its implicits, then its other stats, a line each', () => {
		expect(
			optionLines({ name: 'Fire', implicits: ['Grants Purity of Fire'], explicits: ['A', 'B'] })
		).toBe('Grants Purity of Fire\nA\nB');
	});
});
