import { describe, expect, it } from 'vitest';
import { cellInWords, hintedItemName } from './slot-words.ts';

/** The words of a cell of a slot, its column. */
const wordsOf = (slot: string, column = 0): string => cellInWords({ slot, column, row: 0 });

describe('a slot in words', () => {
	it('says which weapon set a weapon or an offhand is of, the side of a ring', () => {
		expect([wordsOf('Weapon1'), wordsOf('Offhand2'), wordsOf('Ring1'), wordsOf('Ring2')]).toEqual([
			'Weapon · Set I',
			'Offhand · Set II',
			'Ring · left',
			'Ring · right'
		]);
	});

	it('says the flask of life or of mana by its cell, a charm by its number', () => {
		expect([
			wordsOf('Flask1'),
			wordsOf('Flask1', 1),
			wordsOf('Charm1'),
			wordsOf('Charm1', 2)
		]).toEqual(['Flask · life', 'Flask · mana', 'Charm · 1', 'Charm · 3']);
	});

	it('says its name alone where the game has one, an id it doesn’t know as it is', () => {
		expect([wordsOf('Helm1'), wordsOf('Amulet1'), wordsOf('Pocket1')]).toEqual([
			'Helmet',
			'Amulet',
			'Pocket1'
		]);
	});

	it('names the item of a hint, or that it names none', () => {
		expect([
			hintedItemName({ kind: 'unique', name: 'Widowhail' }),
			hintedItemName({ kind: 'named', name: 'Any Belt' }),
			hintedItemName({ kind: 'unnamed' })
		]).toEqual(['Widowhail', 'Any Belt', 'A hint without text']);
	});
});
